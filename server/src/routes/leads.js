import { Router } from 'express';
import { Lead, Account, Activity, Message } from '../models/index.js';
import { ensureAccountAndContact, startDeal, syncNextStepTask } from '../services/salesFlow.js';
import { authorize, scopeFilter, recordScope } from '../middleware/auth.js';
import { makeCrudRouter } from './crud.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { emit } from '../services/events.js';
import { matchExistingCustomer, findDuplicateLead } from '../services/customers.js';
import { ROLES } from '../config/roles.js';

const router = Router();

/**
 * Start deal: put the lead on the pipeline at the first stage. The account and contact already
 * exist (made when the lead was saved); this creates the deal and marks the lead "Deal started".
 * With createDeal false it only marks the lead converted.
 */
router.post(
  '/:id/convert',
  authorize('leads', 'convert'),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findOne({ _id: req.params.id, ...(await recordScope(req.user)), ...req.companyFilter });
    if (!lead) throw notFound('Lead');
    if (lead.status === 'converted') throw badRequest('A deal has already been started for this lead');
    const { createDeal = true, dealName, accountId } = req.body || {};
    if (accountId) lead.account = accountId;
    let out;
    if (createDeal) out = await startDeal(lead, { dealName, user: req.user });
    else out = { ...(await ensureAccountAndContact(lead, req.user)), deal: null };
    const { account, contact, deal } = out;
    const before = lead.toObject();
    Object.assign(lead, {
      status: 'converted',
      convertedAt: new Date(),
      convertedAccount: account?._id,
      convertedContact: contact._id,
      convertedDeal: deal?._id,
      nextFollowUpAt: undefined,
    });
    await lead.save();
    await syncNextStepTask({ lead, dueAt: null });
    if (deal) await syncNextStepTask({ deal, dueAt: deal.nextStepAt, subject: `${deal.nextStep}: ${deal.name}`, user: req.user });
    await Activity.updateMany({ lead: lead._id }, { account: account?._id, contact: contact._id, ...(deal ? { deal: deal._id } : {}) });
    await Message.updateMany({ lead: lead._id }, { contact: contact._id, account: account?._id, ...(deal ? { deal: deal._id } : {}) });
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

export async function afterCreate(lead, req) {
  // Every lead belongs to a person (contact) and, when it names one, a company (account).
  await ensureAccountAndContact(lead, req?.user);
  if (lead.nextFollowUpAt) await syncNextStepTask({ lead, dueAt: lead.nextFollowUpAt, subject: `Follow up ${lead.firstName}${lead.company ? ` (${lead.company})` : ''}`, user: req?.user });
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

/** Editing the follow-up date keeps the one open next-step task in step. Status changes keep their meaning. */
export async function afterUpdate(lead, before, req) {
  const closed = ['converted', 'unqualified'].includes(lead.status);
  const moved = String(before.nextFollowUpAt || '') !== String(lead.nextFollowUpAt || '');
  if (closed && before.status !== lead.status) await syncNextStepTask({ lead, dueAt: null });
  else if (moved) await syncNextStepTask({ lead, dueAt: closed ? null : lead.nextFollowUpAt, subject: `Follow up ${lead.firstName}${lead.company ? ` (${lead.company})` : ''}`, user: req.user });
}

makeCrudRouter({
  Model: Lead,
  beforeCreate,
  afterCreate,
  afterUpdate,
  resource: 'leads',
  kind: 'lead',
  router,
  populate: [{ path: 'owner', select: 'name avatarColor' }, { path: 'nextStepBy', select: 'name avatarColor title role' }, { path: 'team', select: 'name avatarColor title role' }, { path: 'campaign', select: 'name' }, { path: 'existingAccount', select: 'name tier lifetimeValue' }, { path: 'duplicateOf', select: 'firstName lastName status' }, { path: 'account', select: 'name type tier' }, { path: 'contact', select: 'firstName lastName email phone whatsapp' }],
  searchFields: ['firstName', 'lastName', 'company', 'email', 'phone', 'city'],
  filterFields: ['status', 'source', 'industry', 'owner', 'campaign', 'tags', 'persona', 'returning', 'details.track'],
});

export default router;
