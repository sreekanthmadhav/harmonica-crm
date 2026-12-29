import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { listIntegrations, deliver } from '../integrations/index.js';
import { Message, Lead, Contact, Deal } from '../models/index.js';
import { cancelPendingFor } from '../automation/engine.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { phoneRx } from '../services/salesFlow.js';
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

/**
 * Read the sender, subject and text from the payload shapes providers send:
 * our own { from, subject, body }, SendGrid/Mailgun/Postmark inbound email, and the
 * WhatsApp Cloud API webhook (entry[].changes[].value.messages[]).
 */
export function normaliseInbound(channel, b = {}) {
  const wa = b.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (wa) return { from: wa.from, body: wa.text?.body || wa.button?.text || wa.interactive?.button_reply?.title || `[${wa.type}]`, providerMessageId: wa.id };
  const raw = b.from || b.sender || b.From || b.FromFull?.Email || '';
  const email = String(raw).match(/[^\s<>"]+@[^\s<>"]+/)?.[0];
  return {
    from: channel === 'email' ? (email || raw).toLowerCase() : raw,
    subject: b.subject || b.Subject,
    body: b.body || b.text || b['stripped-text'] || b['body-plain'] || b.TextBody || b.StrippedTextReply || '',
    providerMessageId: b.MessageID || b['Message-Id'] || b.messageId,
  };
}

router.post(
  '/webhooks/:channel',
  asyncHandler(async (req, res) => {
    const token = req.query.token || req.headers['x-webhook-token'];
    if (!process.env.INBOUND_WEBHOOK_TOKEN || token !== process.env.INBOUND_WEBHOOK_TOKEN) throw new HttpError(401, 'Bad webhook token');
    const channel = req.params.channel;
    if (!CHANNELS.includes(channel)) throw new HttpError(400, 'Unknown channel');
    const { from, body, subject, providerMessageId } = normaliseInbound(channel, req.body);
    if (!from) return res.json({ ok: true, ignored: true });
    const digits = String(from).replace(/[^\d]/g, '').slice(-10);
    const match = channel === 'email' ? { email: from } : digits.length === 10 ? { $or: [{ whatsapp: phoneRx(digits) }, { phone: phoneRx(digits) }] } : { _id: null };
    const contact = await Contact.findOne(match);
    // The most recent open lead and deal for this person, so the reply lands where the work is.
    const lead = await Lead.findOne({ $or: [match, ...(contact ? [{ contact: contact._id }] : [])] }).sort('-updatedAt');
    const deal = contact ? await Deal.findOne({ contact: contact._id, stage: { $nin: ['won', 'lost'] } }).sort('-updatedAt') : null;
    await Message.create({
      channel, direction: 'inbound', from, subject, body, status: 'delivered', sentAt: new Date(), scheduledAt: new Date(), providerMessageId,
      lead: lead?._id, contact: contact?._id || lead?.contact, account: contact?.account || lead?.account, deal: deal?._id, firm: deal?.firm || lead?.firm,
    });
    const cancelled = await cancelPendingFor({ lead: lead?._id, contact: contact?._id });
    if (lead && lead.status === 'new') {
      lead.status = 'contacted';
      await lead.save();
    }
    res.json({ ok: true, matched: Boolean(lead || contact), cancelled });
  }),
);

export default router;
