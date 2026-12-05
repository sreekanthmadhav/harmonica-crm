import { Router } from 'express';
import { Lead, Account, Contact, Deal, Activity, Company } from '../models/index.js';
import { stagesOf } from '../models/Company.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { makeCrudRouter } from './crud.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { emit } from '../services/events.js';
import { matchExistingCustomer, findDuplicateLead } from '../services/customers.js';
import { ROLES } from '../config/roles.js';

const router = Router();

/**
 * Convert a qualified lead into Account + Contact (+ optional Deal).
 * Re-uses an existing account with the same name if one exists.
 */
router.post(
  '/:id/convert',
  authorize('leads', 'convert'),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findOne({ _id: req.params.id, ...(await scopeFilter(req.user)), ...req.companyFilter });
    if (!lead) throw notFound('Lead');
    if (lead.status === 'converted') throw badRequest('This lead is already converted');
    const { createDeal = true, dealName, accountId } = req.body || {};
    const owner = lead.owner || req.user._id;

    let account = accountId ? await Account.findById(accountId) : lead.existingAccount ? await Account.findById(lead.existingAccount) : null;
    if (!account && lead.company) {
      account = await Account.findOne({ name: new RegExp(`^${lead.company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    }
    if (!account) {
      account = await Account.create({
        name: lead.company || `${lead.name} (individual)`,
        industry: lead.industry,
        phone: lead.phone,
        email: lead.email,
        address: { city: lead.city, state: lead.state, country: lead.country },
        tags: lead.tags,
        owner,
        createdBy: req.user._id,
      });
    }
    const contact = await Contact.create({
      firstName: lead.firstName,
      lastName: lead.lastName,
      account: account._id,
      title: lead.title,
      email: lead.email,
      phone: lead.phone,
      whatsapp: lead.whatsapp,
      consent: lead.consent,
      persona: lead.persona,
      owner,
      createdBy: req.user._id,
    });
    let deal = null;
    if (createDeal) {
      const company = await Company.findById(lead.firm).lean();
      const firstStage = stagesOf(company)[0].key;
      // Carry over the answers the deal also asks for (e.g. OneIQ product, employees, device).
      const dealKeys = new Set((company?.fields?.deal || []).map((f) => f.key));
      const details = Object.fromEntries(Object.entries(lead.details || {}).filter(([k]) => dealKeys.has(k)));
      deal = await Deal.create({
        firm: lead.firm,
        name: dealName || `${account.name}: ${lead.useCases?.[0] || company?.terms?.deal || 'New deal'}`,
        stage: firstStage,
        details,
        account: account._id,
        contact: contact._id,
        lead: lead._id,
        source: lead.source,
        persona: lead.persona,
        useCases: lead.useCases,
        devices: lead.estimatedDevices,
        amountOverride: lead.estimatedValue || undefined,
        owner,
        createdBy: req.user._id,
        stageHistory: [{ stage: firstStage, at: new Date(), by: req.user._id }],
      });
      emit('deal.created', { kind: 'deal', record: deal, user: req.user });
    }
    const before = lead.toObject();
    Object.assign(lead, {
      status: 'converted',
      convertedAt: new Date(),
      convertedAccount: account._id,
      convertedContact: contact._id,
      convertedDeal: deal?._id,
    });
    await lead.save();
    await Activity.updateMany({ lead: lead._id }, { account: account._id, contact: contact._id, ...(deal ? { deal: deal._id } : {}) });
    emit('lead.status_changed', { kind: 'lead', record: lead, before, user: req.user });
    res.json({ lead, account, contact, deal });
  }),
);

/** Check a would-be lead against existing customers and open leads (used by the form before saving). */
router.post(
  '/check',
  authorize('leads', 'read'),
  asyncHandler(async (req, res) => {
    const match = await matchExistingCustomer(req.body || {});
    const dup = req.company ? await findDuplicateLead({ ...req.body, firm: req.company._id }) : null;
    res.json({
      existing: match ? { account: { _id: match.account._id, name: match.account.name, tier: match.account.tier, lifetimeValue: match.account.lifetimeValue }, reason: match.reason } : null,
      duplicate: dup ? { _id: dup._id, name: dup.name, status: dup.status } : null,
    });
  }),
);

/** Returning customers: flag the lead, route it to the account owner, and give it a fast, high-priority follow-up. */
export async function beforeCreate(body, req) {
  const match = await matchExistingCustomer(body);
  if (match?.account) {
    body.returning = true;
    body.existingAccount = match.account._id;
    body.matchReason = match.reason;
    body.score = Math.max(body.score || 0, 60);
    const ownScope = ROLES[req.user.role]?.scope === 'own';
    if (!ownScope && !req.body.owner && match.account.owner) body.owner = match.account.owner;
  }
  const dup = await findDuplicateLead(body);
  if (dup) body.duplicateOf = dup._id;
  return body;
}

export async function afterCreate(lead) {
  if (!lead.returning) return;
  const acc = await Account.findById(lead.existingAccount).select('name tier');
  await Activity.create({
    firm: lead.firm,
    type: 'call',
    priority: 'high',
    subject: `Returning customer: call ${lead.firstName} (${acc?.name || lead.company}) within 2 hours`,
    notes: `${lead.matchReason}. Treat as an existing customer: check their history on the account before calling.`,
    dueAt: new Date(Date.now() + 2 * 3_600_000),
    lead: lead._id,
    account: lead.existingAccount,
    owner: lead.owner,
    system: true,
  });
}

makeCrudRouter({
  Model: Lead,
  beforeCreate,
  afterCreate,
  resource: 'leads',
  kind: 'lead',
  router,
  populate: [{ path: 'owner', select: 'name avatarColor' }, { path: 'campaign', select: 'name' }, { path: 'existingAccount', select: 'name tier lifetimeValue' }, { path: 'duplicateOf', select: 'firstName lastName status' }],
  searchFields: ['firstName', 'lastName', 'company', 'email', 'phone', 'city'],
  filterFields: ['status', 'source', 'industry', 'owner', 'campaign', 'tags', 'persona', 'returning', 'details.track'],
});

export default router;
