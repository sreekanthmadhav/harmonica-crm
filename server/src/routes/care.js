import { Router } from 'express';
import { Lead, Deal, Account, Activity, Subscription } from '../models/index.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { CARE_RULES, TIERS } from '../seed/profiles.js';

const router = Router();
const DAY = 86_400_000;
const OPEN_LEAD = ['new', 'contacted', 'qualified', 'nurturing'];
const LIMIT = 8;
const ago = (days) => new Date(Date.now() - days * DAY);

const leadItem = (l, at) => ({ kind: 'lead', id: l._id, title: [l.firstName, l.lastName].filter(Boolean).join(' '), subtitle: [l.company, l.firm?.shortName || l.firm?.name].filter(Boolean).join(' · '), at, owner: l.owner?.name, returning: l.returningCustomer });
const pop = [{ path: 'owner', select: 'name' }, { path: 'firm', select: 'name shortName brandColor' }];

/**
 * Work queues that make sure no customer is missed, for the selected company
 * (or every company the user can see). Each queue: { key, title, hint, severity, count, items }.
 */
router.get(
  '/',
  authorize('leads', 'read'),
  asyncHandler(async (req, res) => {
    const scope = await scopeFilter(req.user);
    const f = { ...scope, ...req.companyFilter };
    const openLeads = { ...f, status: { $in: OPEN_LEAD } };

    const queue = async (key, title, hint, severity, Model, filter, sort, toItem) => {
      const populate = Model.schema.path('firm') ? pop : [pop[0]];
      const [count, docs] = await Promise.all([Model.countDocuments(filter), Model.find(filter).sort(sort).limit(LIMIT).populate(populate)]);
      return { key, title, hint, severity, count, items: docs.map(toItem) };
    };

    // Open leads with no follow-up date and no open task.
    const noDate = await Lead.find({ ...openLeads, nextFollowUpAt: null }).select('_id').lean();
    const withTask = await Activity.distinct('lead', { lead: { $in: noDate.map((l) => l._id) }, done: false });
    const noStepIds = noDate.map((l) => l._id).filter((id) => !withTask.some((t) => String(t) === String(id)));

    // Customers of this company (won deals) who have not heard from us in 60 days.
    const customerIds = await Deal.distinct('account', { ...req.companyFilter, stage: 'won' });
    const quietFilter = { _id: { $in: customerIds }, $or: [{ 'relationship.lastTouchAt': { $lt: ago(60) } }, { 'relationship.lastTouchAt': null }] };
    const accountScope = scope.owner ? { owner: scope.owner } : {};

    const queues = await Promise.all([
      queue('returning', 'Returning customers waiting', 'Enquiries from people who bought before. Call within 2 hours.', 'high', Lead,
        { ...openLeads, returningCustomer: true }, '-createdAt', (l) => leadItem(l, l.createdAt)),
      queue('unassigned', 'Leads without an owner', 'Give every lead an owner within 1 working hour.', 'high', Lead,
        { ...req.companyFilter, status: { $in: OPEN_LEAD }, owner: null }, 'createdAt', (l) => leadItem(l, l.createdAt)),
      queue('not_contacted', 'New leads not contacted in 24 hours', 'First response within 24 hours.', 'high', Lead,
        { ...f, status: 'new', createdAt: { $lt: ago(1) } }, 'createdAt', (l) => leadItem(l, l.createdAt)),
      queue('overdue', 'Overdue follow-ups', 'The follow-up date has passed.', 'medium', Lead,
        { ...openLeads, nextFollowUpAt: { $lt: new Date() } }, 'nextFollowUpAt', (l) => leadItem(l, l.nextFollowUpAt)),
      queue('no_next_step', 'Open leads with no next step', 'Add a follow-up date or a task.', 'medium', Lead,
        { _id: { $in: noStepIds } }, 'createdAt', (l) => leadItem(l, l.createdAt)),
      queue('stale', 'Leads untouched for 14 days', 'Move forward, nurture, or close with a reason.', 'medium', Lead,
        { ...openLeads, updatedAt: { $lt: ago(14) } }, 'updatedAt', (l) => leadItem(l, l.updatedAt)),
      queue('deals_overdue', 'Deals past their close date', 'Update the close date or the stage.', 'medium', Deal,
        { ...f, stage: { $nin: ['won', 'lost'] }, expectedCloseDate: { $lt: new Date() } }, 'expectedCloseDate',
        (d) => ({ kind: 'deal', id: d._id, title: d.name, subtitle: d.firm?.shortName || d.firm?.name, at: d.expectedCloseDate, owner: d.owner?.name })),
      queue('customers_quiet', 'Customers not contacted in 60 days', 'Call, visit or send an update. Key accounts get a quarterly review.', 'medium', Account,
        { ...quietFilter, ...accountScope }, 'relationship.lastTouchAt',
        (a) => ({ kind: 'account', id: a._id, title: a.name, subtitle: a.relationship?.tier?.replace('_', ' '), at: a.relationship?.lastTouchAt, owner: a.owner?.name })),
      queue('renewals', 'Renewals in the next 60 days', 'Work renewals before the date, not after it.', 'low', Subscription,
        { ...f, status: { $ne: 'cancelled' }, renewalDate: { $lte: new Date(Date.now() + 60 * DAY) } }, 'renewalDate',
        (s) => ({ kind: 'subscription', id: s._id, title: s.planName, subtitle: s.firm?.shortName || s.firm?.name, at: s.renewalDate, owner: s.owner?.name })),
    ]);

    // Group view: customers of one company who could be introduced to another.
    if (!req.company && req.companyIds.length > 1) {
      const filter = { 'relationship.wonDeals': { $gt: 0 }, 'relationship.firms.1': { $exists: false }, ...accountScope };
      const [count, docs] = await Promise.all([
        Account.countDocuments(filter),
        Account.find(filter).sort('-relationship.lifetimeValue').limit(LIMIT).populate('owner', 'name').populate('relationship.firms', 'name shortName'),
      ]);
      queues.push({
        key: 'cross_sell', title: 'Customers of one company only', hint: 'Introduce another company in the group where it fits (see each company\'s profile).', severity: 'low', count,
        items: docs.map((a) => ({ kind: 'account', id: a._id, title: a.name, subtitle: `Buys from ${a.relationship.firms.map((x) => x.shortName || x.name).join(', ')}`, owner: a.owner?.name })),
      });
    }

    // Customer tiers for the accounts this company has sold to (or all accounts in group view).
    const tierMatch = req.company ? { _id: { $in: customerIds } } : {};
    const tierCounts = await Account.aggregate([{ $match: tierMatch }, { $group: { _id: '$relationship.tier', count: { $sum: 1 }, dormant: { $sum: { $cond: ['$relationship.dormant', 1, 0] } } } }]);
    const tiers = TIERS.map((t) => {
      const hit = tierCounts.find((c) => (c._id || 'prospect') === t.key);
      return { ...t, count: hit?.count || 0, dormant: hit?.dormant || 0 };
    });

    res.json({ rules: CARE_RULES, tiers, queues, open: queues.reduce((a, q) => a + (q.key === 'cross_sell' ? 0 : q.count), 0) });
  }),
);

export default router;
