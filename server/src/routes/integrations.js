import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { listIntegrations, deliver } from '../integrations/index.js';
import { Message, Lead, Contact } from '../models/index.js';
import { cancelPendingFor } from '../automation/engine.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { CHANNELS } from '../config/pipeline.js';

const router = Router();

router.get('/', authenticate, authorize('integrations', 'read'), (_req, res) => res.json(listIntegrations()));

router.post(
  '/test',
  authenticate,
  authorize('integrations', 'update'),
  asyncHandler(async (req, res) => {
    const { channel, to } = z.object({ channel: z.enum(CHANNELS), to: z.string().min(3) }).parse(req.body);
    const result = await deliver({ channel, to, subject: 'Harmonica CRM test', body: 'This is a test message from Harmonica CRM.' });
    res.json(result);
  }),
);

/**
 * Inbound webhook (public). Point WhatsApp / email-parse / SMS providers here.
 * Records the reply against the matching lead/contact and stops their
 * pending automated follow-ups. Protect with INBOUND_WEBHOOK_TOKEN.
 *
 * WhatsApp Cloud API verification uses GET with hub.* params.
 */
router.get('/webhooks/:channel', (req, res) => {
  if (req.query['hub.verify_token'] && req.query['hub.verify_token'] === process.env.INBOUND_WEBHOOK_TOKEN) {
    return res.send(req.query['hub.challenge']);
  }
  res.sendStatus(403);
});

router.post(
  '/webhooks/:channel',
  asyncHandler(async (req, res) => {
    const token = req.query.token || req.headers['x-webhook-token'];
    if (!process.env.INBOUND_WEBHOOK_TOKEN || token !== process.env.INBOUND_WEBHOOK_TOKEN) throw new HttpError(401, 'Bad webhook token');
    const channel = req.params.channel;
    // Normalised shape; adapt provider payloads here as integrations go live.
    const { from, body, subject } = req.body;
    if (!from) return res.json({ ok: true, ignored: true });
    const digits = String(from).replace(/[^\d]/g, '').slice(-10);
    const match = channel === 'email' ? { email: String(from).toLowerCase() } : { $or: [{ whatsapp: new RegExp(`${digits}$`) }, { phone: new RegExp(`${digits}$`) }] };
    const [lead, contact] = await Promise.all([Lead.findOne(match), Contact.findOne(match)]);
    await Message.create({ channel, direction: 'inbound', to: from, subject, body, status: 'delivered', sentAt: new Date(), lead: lead?._id, contact: contact?._id, account: contact?.account });
    const cancelled = await cancelPendingFor({ lead: lead?._id, contact: contact?._id });
    if (lead && ['new', 'nurturing'].includes(lead.status)) {
      lead.status = 'contacted';
      await lead.save();
    }
    res.json({ ok: true, matched: Boolean(lead || contact), cancelled });
  }),
);

export default router;
