import { Router } from 'express';
import { Account, Contact, Lead, User, Company } from '../models/index.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { ROLES } from '../config/roles.js';
import { LEAD_SOURCES } from '../config/pipeline.js';
import { SOURCE_LABELS } from '../seed/setup.js';
import { resolveCompanyForCreate } from '../middleware/company.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest } from '../utils/httpError.js';
import { beforeCreate, afterCreate } from './leads.js';

/**
 * Bulk import of people from a spreadsheet (the client parses the CSV and sends rows as objects
 * keyed by the template's field keys, see IMPORT_FIELDS).
 *
 *   POST /api/import/contacts  { rows, dryRun }               -> accounts + contacts (shared across the group)
 *   POST /api/import/leads     { rows, dryRun, firm, source } -> leads for one company, with returning-customer checks
 *
 * dryRun: true checks every row and reports what would happen without saving anything.
 */
const router = Router();
const MAX_ROWS = 2000;

const ROLE_ALIASES = {
  economic_buyer: ['economic buyer', 'decision maker', 'owner', 'buyer', 'approver'],
  technical_buyer: ['technical buyer', 'technical', 'engineer', 'evaluator'],
  user: ['user', 'end user'],
  influencer: ['influencer'],
  champion: ['champion'],
  other: ['other', ''],
};
const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/[_\s]+/g, ' ');
const digits = (s) => String(s || '').replace(/[^\d]/g, '').slice(-10);
const yes = (v) => ['yes', 'y', 'true', '1', 'x', 'opted in', 'ok'].includes(norm(v));
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function role(v) {
  const n = norm(v);
  for (const [key, list] of Object.entries(ROLE_ALIASES)) if (n === norm(key) || list.includes(n)) return key;
  return null;
}
function source(v) {
  const n = norm(v);
  if (!n) return null;
  const hit = LEAD_SOURCES.find((k) => norm(k) === n || norm(SOURCE_LABELS[k]) === n);
  return hit || null;
}
const list = (v) => String(v || '').split(/[;|,]/).map((x) => x.trim()).filter(Boolean);
export const IMPORT_TAG = 'imported';
const withTag = (tags) => [...new Set([...(tags || []), IMPORT_TAG])];

/** Clean one row and say what is wrong with it. */
function clean(raw, { personas, users }) {
  const r = Object.fromEntries(Object.entries(raw || {}).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
  const errors = [];
  const warnings = [];
  let { firstName, lastName } = r;
  if (!firstName && r.fullName) {
    const parts = r.fullName.split(/\s+/);
    firstName = parts.shift();
    lastName = lastName || parts.join(' ');
  }
  if (!firstName) errors.push('First name is missing');
  const email = r.email ? r.email.toLowerCase() : '';
  if (email && !isEmail(email)) errors.push(`"${r.email}" is not an email address`);
  if (!email && !digits(r.phone) && !digits(r.whatsapp)) warnings.push('No email or phone: the person cannot be contacted');
  if (r.phone && digits(r.phone).length < 10) warnings.push(`Phone "${r.phone}" looks short`);
  let decisionRole;
  if (r.decisionRole) {
    decisionRole = role(r.decisionRole);
    if (!decisionRole) warnings.push(`Buying role "${r.decisionRole}" not recognised, set to Other`);
  }
  let persona;
  if (r.persona) {
    const p = personas.find((x) => norm(x.key) === norm(r.persona) || norm(x.name) === norm(r.persona));
    if (p) persona = p.key;
    else warnings.push(`Persona "${r.persona}" not found, left empty`);
  }
  let owner;
  if (r.ownerEmail) {
    owner = users.find((u) => u.email === r.ownerEmail.toLowerCase())?._id;
    if (!owner) warnings.push(`Owner "${r.ownerEmail}" is not a CRM user, you are the owner`);
  }
  const consentEmail = r.consentEmail === undefined || r.consentEmail === '' ? undefined : yes(r.consentEmail);
  const consentWhatsapp = r.consentWhatsapp === undefined || r.consentWhatsapp === '' ? undefined : yes(r.consentWhatsapp);
  return {
    errors, warnings,
    data: {
      firstName, lastName: lastName || undefined, email: email || undefined, phone: r.phone || undefined, whatsapp: r.whatsapp || undefined,
      title: r.title || undefined, department: r.department || undefined, linkedin: r.linkedin || undefined,
      company: r.company || undefined, industry: r.industry || undefined, city: r.city || undefined, state: r.state || undefined,
      decisionRole, persona, owner, tags: list(r.tags), notes: r.notes || undefined, source: r.source, interestedIn: list(r.interestedIn),
      consent: { ...(consentEmail !== undefined && { email: consentEmail }), ...(consentWhatsapp !== undefined && { whatsapp: consentWhatsapp }) },
    },
  };
}

async function context(req, firmIds) {
  const companies = await Company.find({ _id: { $in: firmIds } }).select('profile.personas').lean();
  const personas = companies.flatMap((c) => c.profile?.personas || []);
  const users = await User.find({ active: true }).select('email role').lean();
  return { personas, users };
}

function ownerFor(req, wanted) {
  if (ROLES[req.user.role]?.scope === 'own') return req.user._id;
  return wanted || req.user._id;
}

function checkRows(rows) {
  if (!Array.isArray(rows) || !rows.length) throw badRequest('The file has no rows to import');
  if (rows.length > MAX_ROWS) throw badRequest(`Up to ${MAX_ROWS} rows at a time. Split the file and import it in parts.`);
}

/** People into the shared customer master: an account per company name, a contact per person. Existing people are matched by email or phone and only their empty fields are filled. */
router.post(
  '/contacts',
  authorize('contacts', 'create'),
  asyncHandler(async (req, res) => {
    const { rows, dryRun } = req.body || {};
    const offset = Number(req.body?.offset) || 0;
    const onExisting = req.body?.onExisting === 'skip' ? 'skip' : 'fill';
    const createAccounts = req.body?.createAccounts !== false;
    checkRows(rows);
    const ctx = await context(req, req.companyIds);
    // People this user may change: their own (sales), their team's (BDM) or anyone's (managers).
    const scope = await scopeFilter(req.user);
    const mayEdit = (c) => {
      if (!scope.owner) return true;
      const ids = scope.owner.$in ? scope.owner.$in.map(String) : [String(scope.owner)];
      return !c.owner || ids.includes(String(c.owner));
    };
    const result = { created: 0, updated: 0, unchanged: 0, accountsCreated: 0, failed: 0, rows: [] };
    const accountCache = new Map();
    const seen = new Map();
    for (let i = 0; i < rows.length; i += 1) {
      const line = offset + i + 2; // header is line 1
      const { errors, warnings, data } = clean(rows[i], ctx);
      if (errors.length) {
        result.failed += 1;
        result.rows.push({ line, name: [data.firstName, data.lastName].filter(Boolean).join(' '), action: 'failed', errors, warnings });
        continue;
      }
      // Same person twice in the file.
      const key = data.email || digits(data.phone) || null;
      if (key && seen.has(key)) {
        result.unchanged += 1;
        result.rows.push({ line, name: `${data.firstName} ${data.lastName || ''}`.trim(), action: 'skipped', warnings: [...warnings, `Same person as line ${seen.get(key)}`] });
        continue;
      }
      if (key) seen.set(key, line);

      // Account: find by name (case-insensitive) or create.
      let accountId;
      let accountAction;
      if (data.company) {
        const k = data.company.toLowerCase();
        if (accountCache.has(k)) accountId = accountCache.get(k);
        else {
          const acc = await Account.findOne({ name: new RegExp(`^${escape(data.company)}$`, 'i') }).select('_id').lean();
          if (acc) accountId = acc._id;
          else if (!createAccounts) {
            warnings.push(`Company "${data.company}" is not in the CRM; no account created`);
          } else {
            accountAction = 'new account';
            result.accountsCreated += 1;
            if (!dryRun) {
              const created = await Account.create({ name: data.company, industry: data.industry, address: { city: data.city, state: data.state, country: 'India' }, owner: ownerFor(req, data.owner), createdBy: req.user._id, tags: withTag(data.tags) });
              accountId = created._id;
            } else accountId = `new:${k}`;
          }
          accountCache.set(k, accountId);
        }
      }

      const or = [];
      if (data.email) or.push({ email: data.email });
      const p = digits(data.phone);
      if (p.length === 10) or.push({ phone: new RegExp(`${p}$`) });
      const existing = or.length ? await Contact.findOne({ $or: or }) : null;
      const fields = { firstName: data.firstName, lastName: data.lastName, email: data.email, phone: data.phone, whatsapp: data.whatsapp, title: data.title, department: data.department, linkedin: data.linkedin, persona: data.persona, decisionRole: data.decisionRole, notes: data.notes };
      const name = `${data.firstName} ${data.lastName || ''}`.trim();
      if (existing && (onExisting === 'skip' || !mayEdit(existing))) {
        result.unchanged += 1;
        result.rows.push({ line, name, action: 'skipped', detail: onExisting === 'skip' ? 'Already in the CRM' : 'Already in the CRM, owned by someone outside your team', warnings });
        continue;
      }
      if (existing) {
        const fill = Object.fromEntries(Object.entries(fields).filter(([k, v]) => v && !existing[k] && !(k === 'decisionRole' && existing[k] !== 'other')));
        if (data.decisionRole && existing.decisionRole === 'other') fill.decisionRole = data.decisionRole;
        if (!existing.account && accountId && !String(accountId).startsWith('new:')) fill.account = accountId;
        const newTags = data.tags.filter((t) => !(existing.tags || []).includes(t));
        if (newTags.length) fill.tags = [...(existing.tags || []), ...newTags];
        if (Object.keys(fill).length) {
          result.updated += 1;
          if (!dryRun) await Contact.updateOne({ _id: existing._id }, { $set: fill });
          result.rows.push({ line, name, action: 'updated', detail: `Already in the CRM (matched by ${data.email && existing.email === data.email ? 'email' : 'phone'}); filled ${Object.keys(fill).join(', ')}`, warnings });
        } else {
          result.unchanged += 1;
          result.rows.push({ line, name, action: 'skipped', detail: 'Already in the CRM, nothing new', warnings });
        }
        continue;
      }
      result.created += 1;
      if (!dryRun) {
        await Contact.create({ ...fields, decisionRole: data.decisionRole || 'other', account: accountId, consent: { email: true, whatsapp: false, ...data.consent }, tags: withTag(data.tags), owner: ownerFor(req, data.owner), createdBy: req.user._id });
      }
      result.rows.push({ line, name, action: 'created', detail: accountAction ? `with new account ${data.company}` : data.company ? `at ${data.company}` : '', warnings });
    }
    res.json({ dryRun: Boolean(dryRun), ...result });
  }),
);

/** New enquiries for one company. Each lead goes through the same returning-customer and duplicate checks as a lead typed in by hand. */
router.post(
  '/leads',
  authorize('leads', 'create'),
  asyncHandler(async (req, res) => {
    const { rows, dryRun } = req.body || {};
    const offset = Number(req.body?.offset) || 0;
    checkRows(rows);
    const firm = resolveCompanyForCreate(req, req.body.firm);
    const company = await Company.findById(firm).lean();
    const ctx = await context(req, [firm]);
    const defaultSource = source(req.body.source) || 'other';
    const result = { created: 0, returning: 0, duplicates: 0, failed: 0, rows: [] };
    const seen = new Map();
    for (let i = 0; i < rows.length; i += 1) {
      const line = offset + i + 2;
      const { errors, warnings, data } = clean(rows[i], ctx);
      const name = [data.firstName, data.lastName].filter(Boolean).join(' ');
      if (errors.length) {
        result.failed += 1;
        result.rows.push({ line, name, action: 'failed', errors, warnings });
        continue;
      }
      const key = data.email || digits(data.phone) || null;
      if (key && seen.has(key)) {
        result.duplicates += 1;
        result.rows.push({ line, name, action: 'skipped', warnings: [...warnings, `Same person as line ${seen.get(key)}`] });
        continue;
      }
      if (key) seen.set(key, line);
      let src = defaultSource;
      if (data.source) {
        src = source(data.source);
        if (!src) {
          warnings.push(`Source "${data.source}" not recognised, used ${SOURCE_LABELS[defaultSource] || defaultSource}`);
          src = defaultSource;
        }
      }
      const useCases = data.interestedIn.length ? data.interestedIn : undefined;
      let body = {
        firm, firstName: data.firstName, lastName: data.lastName, email: data.email, phone: data.phone, whatsapp: data.whatsapp, title: data.title,
        company: data.company, industry: data.industry, city: data.city, state: data.state, persona: data.persona, source: src, useCases,
        notes: data.notes, tags: withTag(data.tags), status: 'new', consent: { email: true, ...data.consent }, owner: ownerFor(req, data.owner),
        nextFollowUpAt: new Date(Date.now() + 86_400_000),
      };
      const wantedOwner = Boolean(data.owner);
      body = await beforeCreate(body, { ...req, body: wantedOwner ? { owner: data.owner } : {} });
      if (body.duplicateOf) {
        result.duplicates += 1;
        result.rows.push({ line, name, action: 'skipped', detail: `Already an open lead in ${company?.name || 'this company'}`, warnings });
        continue;
      }
      const flags = [];
      if (body.returning) {
        result.returning += 1;
        flags.push(`Returning customer: ${body.matchReason}. A call is set for within 2 hours.`);
      }
      result.created += 1;
      if (!dryRun) {
        const lead = new Lead({ ...body, createdBy: req.user._id });
        await lead.save();
        await afterCreate(lead, req);
      }
      result.rows.push({ line, name, action: 'created', detail: flags.join('. '), warnings });
    }
    res.json({ dryRun: Boolean(dryRun), company: company?.name, ...result });
  }),
);

export default router;
