import { Router } from 'express';
import { z } from 'zod';
import { Deal, Account, Subscription, Activity } from '../models/index.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { makeCrudRouter } from './crud.js';
import { Company } from '../models/index.js';
import { stagesOf } from '../models/Company.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { emit } from '../services/events.js';
import { refreshAccountStats } from '../services/customers.js';

const router = Router();
const populate = [
  { path: 'owner', select: 'name avatarColor' },
  { path: 'account', select: 'name industry type' },
  { path: 'contact', select: 'firstName lastName email phone whatsapp' },
  { path: 'firm', select: 'name shortName brandColor pipeline useCases key terms delivery' },
];

/** Kanban board: open + recently closed deals grouped by stage. */
router.get(
  '/board',
  authorize('deals', 'read'),
  asyncHandler(async (req, res) => {
    if (!req.company) return res.json({ needsCompany: true, columns: [] });
    const filter = { ...(await scopeFilter(req.user)), ...req.companyFilter };
    if (req.query.owner) filter.owner = req.query.owner === 'me' ? req.user._id : req.query.owner;
    const since = new Date(Date.now() - 90 * 86_400_000);
    filter.$or = [{ stage: { $nin: ['won', 'lost'] } }, { stageChangedAt: { $gte: since } }];
    const deals = await Deal.find(filter).sort('-updatedAt').populate(populate);
    const columns = stagesOf(req.company).map((s) => {
      const items = deals.filter((d) => d.stage === s.key);
      return {
        ...s,
        deals: items,
        count: items.length,
        value: items.reduce((a, d) => a + (d.firstYearValue || 0), 0),
        mrr: items.reduce((a, d) => a + (d.mrr || 0), 0),
      };
    });
    res.json({ columns });
  }),
);

/** When a deal is won: mark account as customer and open subscriptions for its recurring lines. */
async function onWon(deal, user) {
  await Account.updateOne({ _id: deal.account?._id || deal.account, type: { $ne: 'customer' } }, { type: 'customer' });
  const recurring = deal.items.filter((i) => i.billingCycle !== 'one_time');
  const existing = await Subscription.countDocuments({ deal: deal._id });
  if (existing || !recurring.length || !deal.account) return;
  const start = new Date();
  for (const item of recurring) {
    const months = { monthly: 1, quarterly: 3, yearly: 12 }[item.billingCycle];
    const renewal = new Date(start);
    renewal.setMonth(renewal.getMonth() + months);
    await Subscription.create({
      firm: deal.firm?._id || deal.firm,
      account: deal.account?._id || deal.account,
      deal: deal._id,
      product: item.product,
      planName: item.name,
      devices: item.quantity,
      mrr: Math.round((item.quantity * item.unitPrice * (1 - (item.discountPct || 0) / 100)) / months),
      billingCycle: item.billingCycle,
      startDate: start,
      renewalDate: renewal,
      owner: deal.owner?._id || deal.owner,
      createdBy: user._id,
    });
  }
  await Activity.create({
    firm: deal.firm?._id || deal.firm,
    type: 'task',
    subject: `Plan delivery & onboarding for ${deal.name}`,
    dueAt: new Date(Date.now() + 2 * 86_400_000),
    deal: deal._id,
    account: deal.account?._id || deal.account,
    owner: deal.owner?._id || deal.owner,
    system: true,
  });
}

router.patch(
  '/:id/stage',
  authorize('deals', 'update'),
  asyncHandler(async (req, res) => {
    const { stage, lostReason } = z.object({ stage: z.string().min(1), lostReason: z.string().optional() }).parse(req.body);
    const deal = await Deal.findOne({ _id: req.params.id, ...(await scopeFilter(req.user)), ...req.companyFilter });
    if (!deal) throw notFound('Deal');
    const company = deal.firm ? await Company.findById(deal.firm).lean() : null;
    if (!stagesOf(company).some((s) => s.key === stage)) throw badRequest(`Unknown stage "${stage}"`);
    if (deal.stage === stage) return res.json(await deal.populate(populate));
    if (stage === 'lost' && !lostReason && !deal.lostReason) throw badRequest('Please give a reason for losing the deal');
    const before = deal.toObject();
    deal.stage = stage;
    if (lostReason) deal.lostReason = lostReason;
    deal.stageHistory.push({ stage, at: new Date(), by: req.user._id });
    await deal.save();
    await deal.populate(populate);
    await Activity.create({
      firm: deal.firm,
      type: 'note',
      subject: `Stage moved: ${before.stage} → ${stage}`,
      deal: deal._id,
      account: deal.account?._id,
      owner: req.user._id,
      createdBy: req.user._id,
      done: true,
      system: true,
    });
    emit('deal.stage_changed', { kind: 'deal', record: deal, before, user: req.user });
    if (stage === 'won') {
      const first = company?.delivery?.[0];
      if (first && !deal.delivery?.stage) {
        deal.delivery = { stage: first.key, history: [{ stage: first.key, at: new Date(), by: req.user._id }] };
        await deal.save();
      }
      await onWon(deal, req.user);
      emit('deal.won', { kind: 'deal', record: deal, before, user: req.user });
    }
    if (['won', 'lost'].includes(stage) || before.stage === 'won') await refreshAccountStats(deal.account?._id || deal.account);
    if (stage === 'lost') emit('deal.lost', { kind: 'deal', record: deal, before, user: req.user });
    res.json(deal);
  }),
);

/** After-sale track: move a won deal (project, subscription, event) through the company's delivery steps. */
router.patch(
  '/:id/delivery',
  authorize('deals', 'update'),
  asyncHandler(async (req, res) => {
    const { stage } = z.object({ stage: z.string().min(1) }).parse(req.body);
    const deal = await Deal.findOne({ _id: req.params.id, ...(await scopeFilter(req.user)), ...req.companyFilter });
    if (!deal) throw notFound('Deal');
    if (deal.stage !== 'won') throw badRequest('The after-sale track starts when the deal is won');
    const company = await Company.findById(deal.firm).lean();
    const step = (company?.delivery || []).find((d) => d.key === stage);
    if (!step) throw badRequest(`Unknown step "${stage}"`);
    if (deal.delivery?.stage !== stage) {
      deal.delivery = { stage, history: [...(deal.delivery?.history || []), { stage, at: new Date(), by: req.user._id }] };
      await deal.save();
      await Activity.create({
        firm: deal.firm, type: 'note', subject: `After-sale: ${step.label}`, deal: deal._id, account: deal.account,
        owner: req.user._id, createdBy: req.user._id, done: true, system: true,
      });
    }
    res.json(await deal.populate(populate));
  }),
);

// Stage changes must go through /:id/stage (and the after-sale track through /:id/delivery)
// so history, events and subscriptions stay consistent.
router.patch('/:id', (req, _res, next) => {
  delete req.body.stage;
  delete req.body.stageHistory;
  delete req.body.delivery;
  next();
});

makeCrudRouter({
  Model: Deal,
  resource: 'deals',
  kind: 'deal',
  router,
  populate,
  searchFields: ['name', 'nextStep'],
  filterFields: ['stage', 'owner', 'account', 'contact', 'source', 'persona', 'delivery.stage'],
});

export { onWon };
export default router;
