import { Router } from 'express';
import { Lead, Deal, Account, Activity, Subscription, User } from '../models/index.js';
import { HANDOFF_RULES } from '../config/handoffs.js';
import { maybeRunEscalations } from '../services/handoffs.js';
import { scopeFilter } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { can, ROLES } from '../config/roles.js';
import { CARE_RULES } from '../seed/profiles.js';

/**
 * Follow-up radar: everything that is slipping, in one place, so no customer is missed.
 * Scoped to the selected company (or all the user's companies) and to the user's own/team records.
 */
const router = Router();

const DAY = 86_400_000;
const LIMIT = 50;
const OPEN_LEAD = { $nin: ['converted', 'unqualified'] };
const CLOSED = ['won', 'lost'];

const leadOut = (l, why) => ({ kind: 'lead', id: l._id, title: `${l.firstName} ${l.lastName || ''}`.trim(), subtitle: l.company, firm: l.firm, owner: l.owner, at: l.nextFollowUpAt || l.createdAt, returning: !!l.returning, why });
const dealOut = (d, why) => ({ kind: 'deal', id: d._id, title: d.name, subtitle: d.account?.name, firm: d.firm, owner: d.owner, at: d.expectedCloseDate || d.stageChangedAt, value: d.firstYearValue, stage: d.stage, why });

const waited = (ms) => (ms < 2 * DAY ? `${Math.round(ms / 3600_000)} hours` : `${Math.round(ms / DAY)} days`);

/** Thresholds behind the group's care rules (CARE_RULES in seed/profiles.js). */
export const RULES = {
  unassignedLeadHours: 1,
  firstContactHours: 24,
  staleLeadDays: 14,
  staleDealDays: 21,
  quietCustomerDays: 60,
  renewalWindowDays: 60,
};

export async function buildRadar(req) {
  const now = Date.now();
  const scope = await scopeFilter(req.user);
  const cf = req.companyFilter;
  const role = req.user.role;
  const pop = [{ path: 'owner', select: 'name' }, { path: 'firm', select: 'name shortName brandColor' }];
  const sections = [];
  const add = (key, title, hint, severity, items) => sections.push({ key, title, hint, severity, count: items.length, items: items.slice(0, LIMIT) });

  // Calls handed up the team (to a manager, the technical team, the CTO or CEO) that have not been made.
  // Shown to the person who must call, the person who asked, and the managers above them.
  {
    const mine = scope.owner ? (scope.owner.$in || [scope.owner]) : null;
    const hf = { ...cf, role: 'next_step', done: false, handoff: true, dueAt: { $lt: new Date(now) } };
    if (mine) hf.$or = [{ owner: { $in: mine } }, { requestedBy: { $in: mine } }];
    const late = await Activity.find(hf).populate([{ path: 'owner', select: 'name avatarColor' }, { path: 'requestedBy', select: 'name' }, { path: 'firm', select: 'name shortName brandColor' }]).sort('dueAt').lean();
    add('handoffs_late', 'Handed-over calls not made', `Someone was asked to call and has not logged it. Managers are alerted after ${HANDOFF_RULES.escalateAfterHours} hours.`, 'critical', late.map((t) => ({
      kind: t.deal ? 'deal' : 'lead', id: t.deal || t.lead, title: t.subject, subtitle: `${t.owner?.name || 'Someone'} to call${t.requestedBy ? `, asked by ${t.requestedBy.name}` : ''}`, firm: t.firm, owner: t.owner, at: t.dueAt,
      why: `${waited(now - new Date(t.dueAt))} late`,
    })));
  }
  // Managers: people with calls waiting who have not opened the CRM for a few days.
  if (ROLES[role]?.scope !== 'own') {
    const quiet = new Date(now - HANDOFF_RULES.inactiveDays * DAY);
    const people = await User.find({ active: true, ...(scope.owner ? { _id: { $in: scope.owner.$in || [scope.owner] } } : {}), $and: [{ $or: [{ lastSeenAt: { $lt: quiet } }, { lastSeenAt: null }] }] }).select('name avatarColor lastSeenAt lastLoginAt').lean();
    const waiting = new Map((await Activity.aggregate([{ $match: { owner: { $in: people.map((p) => p._id) }, done: false, role: 'next_step' } }, { $group: { _id: '$owner', n: { $sum: 1 } } }])).map((r) => [String(r._id), r.n]));
    const idle = people.filter((p) => waiting.get(String(p._id)));
    add('inactive_people', 'Team members not using the CRM', `Calls are waiting for them and they have not opened the CRM in ${HANDOFF_RULES.inactiveDays} days.`, 'serious', idle.map((p) => ({
      kind: 'person', id: p._id, title: p.name, subtitle: `${waiting.get(String(p._id))} calls waiting`, owner: p, at: p.lastSeenAt || p.lastLoginAt, why: p.lastSeenAt || p.lastLoginAt ? 'Last seen' : 'Never signed in',
    })));
  }

  if (can(role, 'leads', 'read')) {
    const base = { ...cf, ...scope, status: OPEN_LEAD };
    const [returning, unassigned, untouched, noFollow] = await Promise.all([
      Lead.find({ ...base, returning: true }).populate(pop).sort('-createdAt').lean(),
      // Unassigned leads go to managers (team or all scope), who assign them.
      Object.keys(scope).length && ROLES[role]?.scope === 'own' ? [] : Lead.find({ ...cf, status: OPEN_LEAD, owner: null, createdAt: { $lt: new Date(now - RULES.unassignedLeadHours * 3600_000) } }).populate(pop).sort('createdAt').lean(),
      Lead.find({ ...base, $and: [{ owner: { $ne: null } }], status: 'new', createdAt: { $lt: new Date(now - RULES.firstContactHours * 3600_000) } }).populate(pop).sort('createdAt').lean(),
      Lead.find({ ...base, status: { $in: ['contacted', 'qualified'] }, $or: [{ nextFollowUpAt: null }, { nextFollowUpAt: { $lt: new Date(now) } }] }).populate(pop).sort('nextFollowUpAt').lean(),
    ]);
    add('returning', 'Returning customers waiting', 'Existing customers who enquired again. Call within 2 hours.', 'critical', returning.map((l) => leadOut(l, l.matchReason || 'Known customer')));
    add('unassigned', 'Leads with no owner', `Assign within ${RULES.unassignedLeadHours} hours of arrival.`, 'serious', unassigned.map((l) => leadOut(l, 'No owner')));
    add('untouched', 'New leads not contacted', `First contact is due within ${RULES.firstContactHours} hours.`, 'serious', untouched.map((l) => ({ ...leadOut(l, `Waiting ${waited(now - new Date(l.createdAt))}`), at: l.createdAt })));
    const old = await Lead.find({ ...base, status: { $in: ['contacted', 'qualified'] }, createdAt: { $lt: new Date(now - RULES.staleLeadDays * DAY) } }).populate(pop).lean();
    const touched = new Set((await Activity.distinct('lead', { lead: { $in: old.map((l) => l._id) }, createdAt: { $gte: new Date(now - RULES.staleLeadDays * DAY) } })).map(String));
    const stale = old.filter((l) => !touched.has(String(l._id)));
    add('stale_leads', 'Leads with no contact for 14 days', 'Move each one forward, put it in nurture, or close it with a reason.', 'warning', stale.map((l) => leadOut(l, 'No contact logged in 14 days')));
    add('no_followup', 'Leads with no or overdue next step', 'Every active lead needs a dated next follow-up.', 'warning', noFollow.map((l) => leadOut(l, l.nextFollowUpAt ? 'Follow-up overdue' : 'No follow-up date')));
  }

  if (can(role, 'deals', 'read')) {
    const base = { ...cf, ...scope, stage: { $nin: CLOSED } };
    const [noStep, overdue, stale] = await Promise.all([
      Deal.find({ ...base, $or: [{ nextStepAt: null }, { nextStepAt: { $lt: new Date(now) } }] }).populate([...pop, { path: 'account', select: 'name' }]).sort('nextStepAt').lean(),
      Deal.find({ ...base, expectedCloseDate: { $lt: new Date(now) } }).populate([...pop, { path: 'account', select: 'name' }]).sort('expectedCloseDate').lean(),
      Deal.find({ ...base, $or: [{ stageChangedAt: { $lt: new Date(now - RULES.staleDealDays * DAY) } }, { stageChangedAt: null, createdAt: { $lt: new Date(now - RULES.staleDealDays * DAY) } }] }).populate([...pop, { path: 'account', select: 'name' }]).sort('stageChangedAt').lean(),
    ]);
    add('no_next_step', 'Deals with no or overdue next step', 'Every open deal needs one dated next step. Log a call to set it.', 'serious', noStep.map((d) => dealOut(d, d.nextStepAt ? 'Next step overdue' : 'No next step')));
    add('overdue_deals', 'Deals past their close date', 'Update the date or the stage, so the forecast stays honest.', 'serious', overdue.map((d) => dealOut(d, 'Close date passed')));
    add('stale_deals', 'Deals stuck in one stage', `No stage change for ${RULES.staleDealDays} days.`, 'warning', stale.map((d) => dealOut(d, 'Stuck')));
  }

  if (can(role, 'subscriptions', 'read')) {
    const subs = await Subscription.find({ ...cf, ...scope, status: { $ne: 'cancelled' }, renewalDate: { $lt: new Date(now + RULES.renewalWindowDays * DAY) } })
      .populate([...pop, { path: 'account', select: 'name' }]).sort('renewalDate').lean();
    add('renewals', 'Renewals due or overdue', `Renewals in the next ${RULES.renewalWindowDays} days, or already past.`, 'serious', subs.map((s) => ({
      kind: 'subscription', id: s._id, title: s.planName, subtitle: s.account?.name, accountId: s.account?._id, firm: s.firm, owner: s.owner, at: s.renewalDate, value: s.mrr,
      why: new Date(s.renewalDate) < now ? 'Renewal date passed' : `Renews in ${Math.ceil((new Date(s.renewalDate) - now) / DAY)} days`,
    })));
  }

  if (can(role, 'accounts', 'read')) {
    // Customers (anyone who has bought) with no activity logged in the window.
    const customers = await Account.find({ ...scope, wonDeals: { $gt: 0 }, type: { $ne: 'churned' }, firmsBought: { $in: req.companyIds.map(String) } }).populate({ path: 'owner', select: 'name' }).select('name tier lifetimeValue owner lastPurchaseAt lastTouchAt dormant firmsBought').lean();
    const firmIds = req.company ? [String(req.company._id)] : req.companyIds.map(String);
    const relevant = customers.filter((a) => (a.firmsBought || []).some((f) => firmIds.includes(String(f))));
    const since = new Date(now - RULES.quietCustomerDays * DAY);
    const recent = new Set((await Activity.distinct('account', { account: { $in: relevant.map((a) => a._id) }, createdAt: { $gte: since } })).map(String));
    const quiet = relevant.filter((a) => !recent.has(String(a._id)));
    const tierRank = { key: 0, group: 1, repeat: 2, customer: 3, prospect: 4 };
    quiet.sort((a, b) => tierRank[a.tier] - tierRank[b.tier] || b.lifetimeValue - a.lifetimeValue);
    add('quiet_customers', 'Customers gone quiet', `No call, mail or visit logged in ${RULES.quietCustomerDays} days. Key accounts first.`, 'warning', quiet.map((a) => ({
      kind: 'account', id: a._id, title: a.name, subtitle: a.dormant ? 'Dormant: no contact for 90 days' : 'No contact for 60 days', owner: a.owner, value: a.lifetimeValue, at: a.lastTouchAt || a.lastPurchaseAt, tier: a.tier, why: 'Call, visit or send an update',
    })));
    // All-companies view: customers who buy from only one company in the group.
    if (!req.company && req.companyIds.length > 1) {
      const single = relevant.filter((a) => (a.firmsBought || []).length === 1 && a.tier !== 'prospect');
      single.sort((a, b) => tierRank[a.tier] - tierRank[b.tier] || b.lifetimeValue - a.lifetimeValue);
      add('cross_sell', 'Cross-sell chances', 'Customers of one company who may need another. Introduce through the same owner.', 'info', single.map((a) => ({
        kind: 'account', id: a._id, title: a.name, subtitle: 'Buys from one company only', owner: a.owner, value: a.lifetimeValue, tier: a.tier, why: 'See the relationship panel for ideas',
      })));
    }
  }

  const total = sections.filter((s) => s.severity !== 'info').reduce((n, s) => n + s.count, 0);
  return { total, rules: RULES, careRules: CARE_RULES, sections };
}

router.get('/', asyncHandler(async (req, res) => {
  await maybeRunEscalations();
  res.json(await buildRadar(req));
}));

export default router;
