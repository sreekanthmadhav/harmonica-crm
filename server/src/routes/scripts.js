import { Router } from 'express';
import mongoose from 'mongoose';
import { CallScript, Lead, Deal } from '../models/index.js';
import { SCRIPT_PURPOSES } from '../models/CallScript.js';
import { authorize } from '../middleware/auth.js';
import { can } from '../config/roles.js';
import { resolveCompanyForCreate } from '../middleware/company.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';

const router = Router();

const CONTENT = ['title', 'purpose', 'products', 'personas', 'summary', 'sections', 'objections', 'changeNote'];
const content = (body) => {
  const out = Object.fromEntries(CONTENT.filter((k) => k in body).map((k) => [k, body[k]]));
  if (out.sections) out.sections = out.sections.filter((s) => s?.heading || s?.body);
  if (out.objections) out.objections = out.objections.filter((o) => o?.objection || o?.answer);
  if (out.products) out.products = out.products.map((p) => p?._id || p).filter((p) => mongoose.isValidObjectId(p));
  return out;
};
const pop = [
  { path: 'products', select: 'name sku' },
  { path: 'createdBy', select: 'name' },
  { path: 'publishedBy', select: 'name' },
  { path: 'firm', select: 'name shortName brandColor key profile.personas' },
];
const byVersion = (a, b) => b.major - a.major || b.minor - a.minor;

async function load(req, id) {
  if (!mongoose.isValidObjectId(id)) throw notFound('Call script');
  const s = await CallScript.findOne({ _id: id, ...req.companyFilter });
  if (!s) throw notFound('Call script');
  return s;
}

/** The next version number in a family: a minor bump (1.2 -> 1.3) or a major bump (1.2 -> 2.0), counted from the highest version. */
export async function nextVersion(family, bump) {
  const all = await CallScript.find({ family }).select('major minor').lean();
  const top = all.sort(byVersion)[0] || { major: 0, minor: 0 };
  return bump === 'major' ? { major: top.major + 1, minor: 0 } : { major: top.major, minor: top.minor + 1 };
}

/** Make one version live and retire the version that was live before. */
async function publish(script, user) {
  await CallScript.updateMany({ family: script.family, status: 'live', _id: { $ne: script._id } }, { status: 'retired', retiredAt: new Date() });
  script.status = 'live';
  script.publishedAt = new Date();
  script.publishedBy = user._id;
  script.retiredAt = undefined;
  await script.save();
}

/**
 * One row per script: the live version (or the newest version when none is live),
 * with how many versions exist and whether a newer draft is waiting.
 */
router.get(
  '/',
  authorize('scripts', 'read'),
  asyncHandler(async (req, res) => {
    const filter = { ...req.companyFilter };
    if (req.query.product) filter.$or = [{ products: req.query.product }, { products: { $size: 0 } }];
    if (req.query.purpose) filter.purpose = req.query.purpose;
    const all = await CallScript.find(filter).populate(pop).lean({ virtuals: true });
    const families = new Map();
    for (const s of all) {
      const k = String(s.family);
      if (!families.has(k)) families.set(k, []);
      families.get(k).push(s);
    }
    let data = [...families.values()].map((versions) => {
      versions.sort(byVersion);
      const live = versions.find((v) => v.status === 'live');
      const shown = live || versions[0];
      return {
        ...shown,
        version: `${shown.major}.${shown.minor}`,
        versionCount: versions.length,
        draft: versions.find((v) => v.status === 'draft' && byVersion(v, shown) < 0) ? { _id: versions[0]._id, version: `${versions[0].major}.${versions[0].minor}` } : null,
      };
    });
    if (req.query.persona) data = data.filter((s) => !s.personas?.length || s.personas.includes(req.query.persona));
    if (req.query.status) data = data.filter((s) => s.status === req.query.status);
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q) data = data.filter((s) => [s.title, s.summary, ...(s.products || []).map((p) => p.name)].join(' ').toLowerCase().includes(q));
    data.sort((a, b) => String(a.firm?.name).localeCompare(String(b.firm?.name)) || SCRIPT_PURPOSES.indexOf(a.purpose) - SCRIPT_PURPOSES.indexOf(b.purpose) || a.title.localeCompare(b.title));
    res.json({ data, total: data.length });
  }),
);

/**
 * Live scripts that fit a lead or a deal: same company, then ranked by product match,
 * persona match and the purpose that fits where the lead or deal is now.
 */
router.get(
  '/suggest',
  authorize('scripts', 'read'),
  asyncHandler(async (req, res) => {
    let firm;
    let persona;
    let productIds = [];
    let purpose = 'first_call';
    if (req.query.deal) {
      const d = await Deal.findOne({ _id: req.query.deal, ...req.companyFilter }).lean();
      if (!d) throw notFound('Deal');
      ({ firm, persona } = d);
      productIds = (d.items || []).map((i) => String(i.product)).filter(Boolean);
      purpose = d.stage === 'won' ? 'onboarding' : d.stage === 'lost' ? 'win_back' : ['negotiation', 'quote', 'decision', 'selling'].includes(d.stage) ? 'closing' : 'follow_up';
    } else if (req.query.lead) {
      const l = await Lead.findOne({ _id: req.query.lead, ...req.companyFilter }).lean();
      if (!l) throw notFound('Lead');
      ({ firm, persona } = l);
      purpose = l.status === 'new' ? 'first_call' : 'follow_up';
    } else throw badRequest('Give a lead or a deal');
    const scripts = await CallScript.find({ firm, status: 'live' }).populate(pop).lean({ virtuals: true });
    const score = (s) => {
      const ids = (s.products || []).map((p) => String(p._id));
      let n = 0;
      if (ids.some((id) => productIds.includes(id))) n += 4;
      else if (!ids.length) n += 1;
      if (persona && s.personas?.includes(persona)) n += 3;
      else if (s.personas?.length && persona && !s.personas.includes(persona)) n -= 2;
      if (s.purpose === purpose) n += 2;
      return n;
    };
    const data = scripts.map((s) => ({ ...s, version: `${s.major}.${s.minor}`, match: score(s) })).sort((a, b) => b.match - a.match || a.title.localeCompare(b.title));
    res.json({ data, purpose, persona });
  }),
);

/** Every version of one script, newest first. */
router.get(
  '/:id/versions',
  authorize('scripts', 'read'),
  asyncHandler(async (req, res) => {
    const s = await load(req, req.params.id);
    const data = (await CallScript.find({ family: s.family }).populate(pop).lean({ virtuals: true })).sort(byVersion).map((v) => ({ ...v, version: `${v.major}.${v.minor}` }));
    res.json({ data });
  }),
);

router.get(
  '/:id',
  authorize('scripts', 'read'),
  asyncHandler(async (req, res) => {
    const s = await load(req, req.params.id);
    res.json(await s.populate(pop));
  }),
);

/** A new script starts at version 1.0. Pass publish: true to make it live straight away (needs the publish right). */
router.post(
  '/',
  authorize('scripts', 'create'),
  asyncHandler(async (req, res) => {
    const firm = resolveCompanyForCreate(req, req.body.firm);
    const body = content(req.body);
    if (!body.title) throw badRequest('Give the script a title', { title: 'Required' });
    const s = new CallScript({ ...body, firm, major: 1, minor: 0, status: 'draft', createdBy: req.user._id });
    await s.save();
    if (req.body.publish) {
      if (!can(req.user.role, 'scripts', 'publish')) throw forbidden('Only a manager can publish a script');
      await publish(s, req.user);
    }
    res.status(201).json(await s.populate(pop));
  }),
);

/** Save changes as a new version (bump: "minor" or "major"). The new version is a draft until it is published. */
router.post(
  '/:id/versions',
  authorize('scripts', 'create'),
  asyncHandler(async (req, res) => {
    const base = await load(req, req.params.id);
    const bump = req.body.bump === 'major' ? 'major' : 'minor';
    const { major, minor } = await nextVersion(base.family, bump);
    const from = base.toObject();
    const s = new CallScript({
      ...Object.fromEntries(CONTENT.map((k) => [k, from[k]])),
      changeNote: undefined,
      ...content(req.body),
      firm: base.firm, family: base.family, major, minor, status: 'draft', createdBy: req.user._id,
    });
    await s.save();
    if (req.body.publish) {
      if (!can(req.user.role, 'scripts', 'publish')) throw forbidden('Only a manager can publish a script');
      await publish(s, req.user);
    }
    res.status(201).json(await s.populate(pop));
  }),
);

/** Drafts can be edited in place. Live and retired versions are kept as they were: save a new version instead. */
router.patch(
  '/:id',
  authorize('scripts', 'update'),
  asyncHandler(async (req, res) => {
    const s = await load(req, req.params.id);
    if (s.status !== 'draft') throw badRequest(`Version ${s.major}.${s.minor} is ${s.status}. Save your changes as a new version instead.`);
    s.set(content(req.body));
    await s.save();
    res.json(await s.populate(pop));
  }),
);

router.post(
  '/:id/publish',
  authorize('scripts', 'publish'),
  asyncHandler(async (req, res) => {
    const s = await load(req, req.params.id);
    await publish(s, req.user);
    res.json(await s.populate(pop));
  }),
);

/** Take a script off the floor without deleting its history. */
router.post(
  '/:id/retire',
  authorize('scripts', 'publish'),
  asyncHandler(async (req, res) => {
    const s = await load(req, req.params.id);
    s.status = 'retired';
    s.retiredAt = new Date();
    await s.save();
    res.json(await s.populate(pop));
  }),
);

/** Delete a draft version, or (with ?all=true and the delete right) the whole script with every version. */
router.delete(
  '/:id',
  authorize('scripts', 'update'),
  asyncHandler(async (req, res) => {
    const s = await load(req, req.params.id);
    if (req.query.all === 'true') {
      if (!can(req.user.role, 'scripts', 'delete')) throw forbidden();
      const r = await CallScript.deleteMany({ family: s.family });
      return res.json({ deleted: r.deletedCount });
    }
    if (s.status !== 'draft') throw badRequest('Only a draft version can be deleted. Retire a live version instead.');
    await s.deleteOne();
    res.json({ deleted: 1 });
  }),
);

export default router;
