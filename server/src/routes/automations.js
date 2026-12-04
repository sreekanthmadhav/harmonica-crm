import { Router } from 'express';
import { Automation, Lead, Deal, Subscription } from '../models/index.js';
import { TRIGGER_EVENTS } from '../models/Automation.js';
import { authorize } from '../middleware/auth.js';
import { makeCrudRouter } from './crud.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { runAutomation, matchesConditions } from '../automation/engine.js';

const router = Router();

router.get('/events', authorize('automations', 'read'), (_req, res) => res.json(TRIGGER_EVENTS));

/** Run an automation now against one record (useful for testing a sequence). */
router.post(
  '/:id/run',
  authorize('automations', 'update'),
  asyncHandler(async (req, res) => {
    const automation = await Automation.findOne({ _id: req.params.id, ...req.companyFilter });
    if (!automation) throw notFound('Automation');
    const { recordId } = req.body || {};
    const kind = automation.trigger.event.split('.')[0];
    const Model = { lead: Lead, deal: Deal, subscription: Subscription }[kind];
    const record = await Model.findById(recordId);
    if (!record) throw badRequest(`Pick a ${kind} to run this on`);
    const queued = await runAutomation(automation, { kind, record, user: req.user });
    res.json({ queued, conditionsMatch: matchesConditions(automation.trigger.conditions, record.toObject()) });
  }),
);

makeCrudRouter({
  Model: Automation,
  resource: 'automations',
  router,
  ownerScoped: false,
  populate: [{ path: 'createdBy', select: 'name' }],
  searchFields: ['name', 'description'],
  filterFields: ['active'],
  defaultSort: '-active name',
});

export default router;
