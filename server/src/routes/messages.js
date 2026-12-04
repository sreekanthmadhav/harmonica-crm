import { Router } from 'express';
import { z } from 'zod';
import { Message, Lead, Contact } from '../models/index.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/httpError.js';
import { processDueMessages } from '../automation/worker.js';
import { CHANNELS } from '../config/pipeline.js';
import { ROLES } from '../config/roles.js';
import { resolveCompanyForCreate } from '../middleware/company.js';

const router = Router();

async function visibleRecordFilter(user) {
  if (ROLES[user.role].scope === 'all') return {};
  const scope = await scopeFilter(user);
  const [leads, contacts] = await Promise.all([Lead.find(scope).distinct('_id'), Contact.find(scope).distinct('_id')]);
  return { $or: [{ lead: { $in: leads } }, { contact: { $in: contacts } }, { createdBy: user._id }] };
}

router.get(
  '/',
  authorize('messages', 'read'),
  asyncHandler(async (req, res) => {
    const filter = { ...(await visibleRecordFilter(req.user)), ...req.companyFilter };
    for (const k of ['status', 'channel', 'lead', 'contact', 'deal', 'account', 'automation', 'campaign']) {
      if (req.query[k]) filter[k] = req.query[k];
    }
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const [data, total] = await Promise.all([
      Message.find(filter)
        .sort('-scheduledAt')
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('lead', 'firstName lastName company')
        .populate('contact', 'firstName lastName')
        .populate('automation', 'name')
        .populate('campaign', 'name'),
      Message.countDocuments(filter),
    ]);
    res.json({ data, total, page, pages: Math.ceil(total / limit) || 1 });
  }),
);

/** Compose a one-off message (sent now, or scheduled). */
router.post(
  '/',
  authorize('messages', 'create'),
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        channel: z.enum(CHANNELS),
        to: z.string().min(3),
        subject: z.string().optional(),
        body: z.string().min(1),
        scheduledAt: z.coerce.date().optional(),
        lead: z.string().optional(),
        contact: z.string().optional(),
        account: z.string().optional(),
        deal: z.string().optional(),
        firm: z.string().optional(),
      })
      .parse(req.body);
    const msg = await Message.create({ ...input, firm: resolveCompanyForCreate(req, input.firm), createdBy: req.user._id, scheduledAt: input.scheduledAt || new Date() });
    if (msg.scheduledAt <= new Date()) await processDueMessages(5);
    res.status(201).json(await Message.findById(msg._id));
  }),
);

router.post(
  '/:id/cancel',
  authorize('messages', 'update'),
  asyncHandler(async (req, res) => {
    const msg = await Message.findOneAndUpdate({ _id: req.params.id, status: 'queued', ...req.companyFilter }, { status: 'cancelled', error: 'Cancelled by user' }, { new: true });
    if (!msg) throw notFound('Queued message');
    res.json(msg);
  }),
);

export default router;
