import { Router } from 'express';
import { Lead, Deal, Activity, Subscription, Campaign, User, Message, Company } from '../models/index.js';
import { stagesOf } from '../models/Company.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const startOfMonth = (d = new Date(), offset = 0) => new Date(d.getFullYear(), d.getMonth() + offset, 1);

router.get(
  '/',
  authorize('dashboard', 'read'),
  asyncHandler(async (req, res) => {
    const scope = { ...(await scopeFilter(req.user)), ...req.companyFilter };
    const OPEN = { $nin: ['won', 'lost'] };
    const owner = req.query.owner === 'me' ? { owner: req.user._id } : {};
    const f = { ...scope, ...owner };
    const monthStart = startOfMonth();
    const lastMonthStart = startOfMonth(new Date(), -1);
    const sixMonthsAgo = startOfMonth(new Date(), -5);
    const in60 = new Date(Date.now() + 60 * 86_400_000);
    const endToday = new Date();
    endToday.setHours(23, 59, 59, 999);

    const [
      pipelineByStage,
      wonThisMonth,
      wonLastMonth,
      leadsThisMonth,
      leadsLastMonth,
      leadsBySource,
      leadStatus,
      revenueTrend,
      subs,
      renewals,
      myTasks,
      overdueCount,
      leaderboard,
      campaigns,
      messageStats,
      industryMix,
      closedThisQuarter,
    ] = await Promise.all([
      Deal.aggregate([
        { $match: { ...f, stage: OPEN } },
        { $group: { _id: req.company ? '$stage' : '$firm', count: { $sum: 1 }, value: { $sum: '$firstYearValue' }, mrr: { $sum: '$mrr' }, weighted: { $sum: { $multiply: ['$firstYearValue', { $divide: ['$probability', 100] }] } } } },
      ]),
      Deal.aggregate([{ $match: { ...f, stage: 'won', wonAt: { $gte: monthStart } } }, { $group: { _id: null, count: { $sum: 1 }, value: { $sum: '$firstYearValue' }, mrr: { $sum: '$mrr' } } }]),
      Deal.aggregate([{ $match: { ...f, stage: 'won', wonAt: { $gte: lastMonthStart, $lt: monthStart } } }, { $group: { _id: null, count: { $sum: 1 }, value: { $sum: '$firstYearValue' } } }]),
      Lead.countDocuments({ ...f, createdAt: { $gte: monthStart } }),
      Lead.countDocuments({ ...f, createdAt: { $gte: lastMonthStart, $lt: monthStart } }),
      Lead.aggregate([{ $match: f }, { $group: { _id: '$source', count: { $sum: 1 }, converted: { $sum: { $cond: [{ $eq: ['$status', 'converted'] }, 1, 0] } } } }, { $sort: { count: -1 } }]),
      Lead.aggregate([{ $match: f }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Deal.aggregate([
        { $match: { ...f, stage: 'won', wonAt: { $gte: sixMonthsAgo } } },
        { $group: { _id: { y: { $year: '$wonAt' }, m: { $month: '$wonAt' } }, hardware: { $sum: '$oneTimeValue' }, mrr: { $sum: '$mrr' }, count: { $sum: 1 } } },
      ]),
      Subscription.aggregate([{ $match: { ...f, status: { $in: ['active', 'trial', 'past_due'] } } }, { $group: { _id: '$status', mrr: { $sum: '$mrr' }, devices: { $sum: '$devices' }, count: { $sum: 1 } } }]),
      Subscription.find({ ...f, status: { $ne: 'cancelled' }, renewalDate: { $lte: in60 } }).sort('renewalDate').limit(8).populate('account', 'name'),
      Activity.find({ owner: req.user._id, ...req.companyFilter, done: false, dueAt: { $lte: endToday } }).sort('dueAt').limit(10).populate('deal', 'name').populate('lead', 'firstName lastName company').populate('account', 'name'),
      Activity.countDocuments({ ...f, done: false, dueAt: { $lt: new Date() } }),
      Deal.aggregate([
        { $match: { ...scope, stage: 'won', wonAt: { $gte: startOfMonth(new Date(), -2) } } },
        { $group: { _id: '$owner', value: { $sum: '$firstYearValue' }, count: { $sum: 1 } } },
        { $sort: { value: -1 } },
        { $limit: 6 },
      ]),
      Campaign.find({ ...req.companyFilter, status: { $in: ['running', 'completed', 'scheduled'] } }).sort('-startDate').limit(5).select('name channel status metrics budget spend'),
      Message.aggregate([{ $match: { ...req.companyFilter, createdAt: { $gte: startOfMonth(new Date(), -1) } } }, { $group: { _id: { channel: '$channel', status: '$status' }, count: { $sum: 1 } } }]),
      Deal.aggregate([
        { $match: { ...f, stage: { $nin: ['lost'] } } },
        { $lookup: { from: 'accounts', localField: 'account', foreignField: '_id', as: 'acc' } },
        { $unwind: { path: '$acc', preserveNullAndEmptyArrays: true } },
        { $group: { _id: { $ifNull: ['$acc.industry', 'Other'] }, value: { $sum: '$firstYearValue' }, count: { $sum: 1 } } },
        { $sort: { value: -1 } },
      ]),
      Deal.aggregate([
        { $match: { ...f, stage: { $in: ['won', 'lost'] }, stageChangedAt: { $gte: startOfMonth(new Date(), -2) } } },
        { $group: { _id: '$stage', count: { $sum: 1 } } },
      ]),
    ]);

    const users = await User.find({ _id: { $in: leaderboard.map((l) => l._id) } }).select('name avatarColor title');
    const byStage = Object.fromEntries(pipelineByStage.map((s) => [String(s._id), s]));
    let groups;
    if (req.company) {
      groups = stagesOf(req.company).filter((s) => !['won', 'lost'].includes(s.key)).map((s) => ({ key: s.key, label: s.label }));
    } else {
      const companies = await Company.find({ _id: { $in: req.companyIds } }).sort('sortOrder name');
      groups = companies.map((c) => ({ key: String(c._id), label: c.shortName || c.name, color: c.brandColor }));
    }
    const pipeline = groups.map((s) => ({
      stage: s.key,
      label: s.label,
      color: s.color,
      count: byStage[s.key]?.count || 0,
      value: Math.round(byStage[s.key]?.value || 0),
      weighted: Math.round(byStage[s.key]?.weighted || 0),
      mrr: byStage[s.key]?.mrr || 0,
    }));
    const months = Array.from({ length: 6 }, (_, i) => startOfMonth(new Date(), i - 5));
    const trend = months.map((m) => {
      const hit = revenueTrend.find((r) => r._id.y === m.getFullYear() && r._id.m === m.getMonth() + 1);
      return { month: m.toLocaleString('en-IN', { month: 'short' }), hardware: hit?.hardware || 0, newMrr: hit?.mrr || 0, deals: hit?.count || 0 };
    });
    const activeSubs = subs.filter((s) => s._id !== 'past_due');
    const mrr = activeSubs.reduce((a, s) => a + s.mrr, 0);
    const closed = Object.fromEntries(closedThisQuarter.map((c) => [c._id, c.count]));
    const totalLeads = leadStatus.reduce((a, s) => a + s.count, 0);
    const converted = leadStatus.find((s) => s._id === 'converted')?.count || 0;

    res.json({
      groupedBy: req.company ? 'stage' : 'company',
      kpis: {
        openPipeline: pipeline.reduce((a, s) => a + s.value, 0),
        weightedPipeline: pipeline.reduce((a, s) => a + s.weighted, 0),
        openDeals: pipeline.reduce((a, s) => a + s.count, 0),
        wonThisMonth: wonThisMonth[0]?.value || 0,
        wonDealsThisMonth: wonThisMonth[0]?.count || 0,
        wonLastMonth: wonLastMonth[0]?.value || 0,
        newLeads: leadsThisMonth,
        newLeadsLastMonth: leadsLastMonth,
        mrr,
        arr: mrr * 12,
        devicesUnderSubscription: activeSubs.reduce((a, s) => a + s.devices, 0),
        pastDueMrr: subs.find((s) => s._id === 'past_due')?.mrr || 0,
        leadConversionRate: totalLeads ? Math.round((converted / totalLeads) * 100) : 0,
        winRate: closed.won || closed.lost ? Math.round(((closed.won || 0) / ((closed.won || 0) + (closed.lost || 0))) * 100) : 0,
        overdueTasks: overdueCount,
      },
      pipeline,
      trend,
      leadsBySource: leadsBySource.map((s) => ({ source: s._id, count: s.count, converted: s.converted })),
      leadStatus: leadStatus.map((s) => ({ status: s._id, count: s.count })),
      industryMix: industryMix.map((i) => ({ industry: i._id, value: i.value, count: i.count })),
      renewals,
      myTasks,
      leaderboard: leaderboard.map((l) => ({ ...l, user: users.find((u) => String(u._id) === String(l._id)) })),
      campaigns,
      messageStats: messageStats.map((m) => ({ ...m._id, count: m.count })),
    });
  }),
);

export default router;
