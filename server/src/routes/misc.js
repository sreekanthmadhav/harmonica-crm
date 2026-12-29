import { Router } from 'express';
import mongoose from 'mongoose';
import { Lead, Account, Contact, Deal, Activity, Message } from '../models/index.js';
import { scopeFilter, recordScope } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { can, ROLES, PERMISSIONS, GRANTS, scopeOf } from '../config/roles.js';
import * as pipeline from '../config/pipeline.js';
import { TRIGGER_EVENTS } from '../models/Automation.js';
import { SOURCE_LABELS } from '../seed/setup.js';
import { SCRIPT_PURPOSES } from '../models/CallScript.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';

const router = Router();

router.get('/meta', (_req, res) => {
  res.json({
    roles: ROLES,
    permissions: PERMISSIONS,
    grants: GRANTS,
    leadStatuses: pipeline.LEAD_STATUSES,
    leadStatusLabels: pipeline.LEAD_STATUS_LABELS,
    callOutcomes: pipeline.CALL_OUTCOMES,
    leadSources: pipeline.LEAD_SOURCES,
    dealStages: pipeline.DEAL_STAGES,
    industries: pipeline.INDUSTRIES,
    useCases: pipeline.USE_CASES,
    productTypes: pipeline.PRODUCT_TYPES,
    billingCycles: pipeline.BILLING_CYCLES,
    activityTypes: pipeline.ACTIVITY_TYPES,
    channels: pipeline.CHANNELS,
    triggerEvents: TRIGGER_EVENTS,
    sourceLabels: SOURCE_LABELS,
    scriptPurposes: SCRIPT_PURPOSES,
  });
});

/** Global search across the records the user can see. */
router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json({ results: [] });
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const scope = await scopeFilter(req.user);
    const role = req.user;
    const jobs = [];
    if (can(role, 'leads', 'read')) jobs.push(Lead.find({ ...scope, ...req.companyFilter, $or: [{ firstName: rx }, { lastName: rx }, { company: rx }, { email: rx }, { phone: rx }] }).limit(6).then((r) => r.map((x) => ({ kind: 'lead', id: x._id, title: x.name, subtitle: x.company }))));
    if (can(role, 'accounts', 'read')) jobs.push(Account.find({ ...scope, $or: [{ name: rx }, { 'address.city': rx }] }).limit(6).then((r) => r.map((x) => ({ kind: 'account', id: x._id, title: x.name, subtitle: x.industry }))));
    if (can(role, 'contacts', 'read')) jobs.push(Contact.find({ ...scope, $or: [{ firstName: rx }, { lastName: rx }, { email: rx }, { phone: rx }] }).limit(6).populate('account', 'name').then((r) => r.map((x) => ({ kind: 'contact', id: x._id, title: x.name, subtitle: x.account?.name }))));
    if (can(role, 'deals', 'read')) jobs.push(Deal.find({ ...scope, ...req.companyFilter, name: rx }).limit(6).then((r) => r.map((x) => ({ kind: 'deal', id: x._id, title: x.name, subtitle: x.stage }))));
    res.json({ results: (await Promise.all(jobs)).flat() });
  }),
);

/** Combined activity + message timeline for any record. */
router.get(
  '/timeline/:kind/:id',
  asyncHandler(async (req, res) => {
    const { kind, id } = req.params;
    const Model = { lead: Lead, account: Account, contact: Contact, deal: Deal }[kind];
    if (!Model || !mongoose.isValidObjectId(id)) throw badRequest('Bad record');
    if (!can(req.user, `${kind}s`, 'read')) throw forbidden();
    const scope = ['lead', 'deal'].includes(kind) ? await recordScope(req.user) : await scopeFilter(req.user);
    if (!(await Model.exists({ _id: id, ...scope, ...(['lead', 'deal'].includes(kind) ? req.companyFilter : {}) }))) throw notFound();
    const [activities, messages] = await Promise.all([
      Activity.find({ [kind]: id, ...(['lead', 'deal'].includes(kind) ? {} : req.companyFilter) }).sort('-createdAt').limit(100).populate('owner', 'name avatarColor'),
      Message.find({ [kind]: id, ...(['lead', 'deal'].includes(kind) ? {} : req.companyFilter) }).sort('-scheduledAt').limit(100).populate('automation', 'name').populate('campaign', 'name'),
    ]);
    const items = [
      ...activities.map((a) => ({ kind: 'activity', at: a.completedAt || a.dueAt || a.createdAt, item: a })),
      ...messages.map((m) => ({ kind: 'message', at: m.sentAt || m.scheduledAt, item: m })),
    ].sort((a, b) => new Date(b.at) - new Date(a.at));
    res.json({ items });
  }),
);

export default router;
