import { Router } from 'express';
import { z } from 'zod';
import { Deal, Activity, Lead } from '../models/index.js';
import { moveDealStage, setCheck, syncNextStepTask, onWon } from '../services/salesFlow.js';
import { authorize, scopeFilter, recordScope } from '../middleware/auth.js';
import { makeCrudRouter } from './crud.js';
import { Company } from '../models/index.js';
import { stagesOf } from '../models/Company.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';

const router = Router();
const populate = [
  { path: 'owner', select: 'name avatarColor' },
  { path: 'nextStepBy', select: 'name avatarColor title role' },
  { path: 'team', select: 'name avatarColor title role' },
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
    const filter = { ...(await recordScope(req.user)), ...req.companyFilter };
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
    // Open leads not yet on the pipeline, so every enquiry that arrived is in sight.
    const leadFilter = { ...(await recordScope(req.user)), ...req.companyFilter, status: { $in: ['new', 'contacted', 'qualified'] } };
    if (req.query.owner) leadFilter.owner = filter.owner;
    const leads = await Lead.find(leadFilter).sort('-createdAt').limit(100).select('firstName lastName company status source useCases estimatedDevices estimatedValue nextFollowUpAt owner returning createdAt').populate({ path: 'owner', select: 'name avatarColor' });
    res.json({ columns, leads });
  }),
);

router.patch(
  '/:id/stage',
  authorize('deals', 'update'),
  asyncHandler(async (req, res) => {
    const { stage, lostReason } = z.object({ stage: z.string().min(1), lostReason: z.string().optional() }).parse(req.body);
    const deal = await Deal.findOne({ _id: req.params.id, ...(await recordScope(req.user)), ...req.companyFilter });
    if (!deal) throw notFound('Deal');
    await moveDealStage(deal, stage, { lostReason, user: req.user });
    res.json(await deal.populate(populate));
  }),
);

/** Tick or untick an item of a stage checklist (any stage, so missed items can be caught up). */
router.patch(
  '/:id/checks',
  authorize('deals', 'update'),
  asyncHandler(async (req, res) => {
    const { stage, item, done } = z.object({ stage: z.string().min(1), item: z.string().min(1), done: z.boolean() }).parse(req.body);
    const deal = await Deal.findOne({ _id: req.params.id, ...(await recordScope(req.user)), ...req.companyFilter });
    if (!deal) throw notFound('Deal');
    await setCheck(deal, stage, item, done, req.user);
    res.json(await deal.populate(populate));
  }),
);

/** After-sale track: move a won deal (project, subscription, event) through the company's delivery steps. */
router.patch(
  '/:id/delivery',
  authorize('deals', 'update'),
  asyncHandler(async (req, res) => {
    const { stage } = z.object({ stage: z.string().min(1) }).parse(req.body);
    const deal = await Deal.findOne({ _id: req.params.id, ...(await recordScope(req.user)), ...req.companyFilter });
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
  delete req.body.checks;
  delete req.body.stageHistory;
  delete req.body.delivery;
  next();
});

makeCrudRouter({
  Model: Deal,
  // Editing the next step or its date keeps the one open next-step task in step.
  afterUpdate: async (deal, before, req) => {
    const open = !['won', 'lost'].includes(deal.stage);
    if (String(before.nextStepAt || '') !== String(deal.nextStepAt || '') || before.nextStep !== deal.nextStep) {
      await syncNextStepTask({ deal, dueAt: open ? deal.nextStepAt : null, subject: `${deal.nextStep || 'Next step'}: ${deal.name}`, user: req.user });
    }
  },
  afterCreate: async (deal, req) => {
    if (deal.nextStepAt) await syncNextStepTask({ deal, dueAt: deal.nextStepAt, subject: `${deal.nextStep || 'Next step'}: ${deal.name}`, user: req.user });
  },
  resource: 'deals',
  kind: 'deal',
  router,
  populate,
  searchFields: ['name', 'nextStep'],
  filterFields: ['stage', 'owner', 'account', 'contact', 'source', 'persona', 'delivery.stage'],
});

export { onWon };
export default router;
