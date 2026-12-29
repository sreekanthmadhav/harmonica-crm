import { Router } from 'express';
import { z } from 'zod';
import { Message, Lead, Contact, Deal, Attachment } from '../models/index.js';
import { MAX_ATTACHMENT_BYTES } from '../models/Attachment.js';
import { authorize, scopeFilter, recordScope } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { processDueMessages } from '../automation/worker.js';
import { cancelPendingFor } from '../automation/engine.js';
import { CHANNELS } from '../config/pipeline.js';
import { ROLES } from '../config/roles.js';
import { resolveCompanyForCreate } from '../middleware/company.js';
import { autoTick } from '../services/salesFlow.js';

const router = Router();
const id = (x) => x?._id || x;

async function visibleRecordFilter(user) {
  if (ROLES[user.role].scope === 'all') return {};
  const scope = await scopeFilter(user);
  const [leads, contacts] = await Promise.all([Lead.find(scope).distinct('_id'), Contact.find(scope).distinct('_id')]);
  return { $or: [{ lead: { $in: leads } }, { contact: { $in: contacts } }, { createdBy: user._id }] };
}

const msgPop = [
  { path: 'lead', select: 'firstName lastName company' },
  { path: 'contact', select: 'firstName lastName' },
  { path: 'automation', select: 'name' },
  { path: 'campaign', select: 'name' },
  { path: 'createdBy', select: 'name avatarColor' },
];

router.get(
  '/',
  authorize('messages', 'read'),
  asyncHandler(async (req, res) => {
    const filter = { ...(await visibleRecordFilter(req.user)), ...req.companyFilter };
    for (const k of ['status', 'channel', 'lead', 'contact', 'deal', 'account', 'automation', 'campaign', 'direction']) {
      if (req.query[k]) filter[k] = req.query[k];
    }
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const [data, total] = await Promise.all([
      Message.find(filter).sort('-scheduledAt').skip((page - 1) * limit).limit(limit).populate(msgPop),
      Message.countDocuments(filter),
    ]);
    res.json({ data, total, page, pages: Math.ceil(total / limit) || 1 });
  }),
);

/**
 * Conversation: every email, WhatsApp and SMS with the person behind a lead, deal or contact,
 * in and out, oldest first, across the records that belong to them.
 */
router.get(
  '/conversation',
  authorize('messages', 'read'),
  asyncHandler(async (req, res) => {
    const scope = await scopeFilter(req.user);
    const shared = await recordScope(req.user);
    const or = [];
    const contacts = new Set();
    let to = {};
    if (req.query.deal) {
      const deal = await Deal.findOne({ _id: req.query.deal, ...shared, ...req.companyFilter }).populate('contact');
      if (!deal) throw notFound('Deal');
      or.push({ deal: deal._id });
      if (deal.lead) or.push({ lead: deal.lead });
      if (deal.contact) { contacts.add(String(deal.contact._id)); to = deal.contact; }
    }
    if (req.query.lead) {
      const lead = await Lead.findOne({ _id: req.query.lead, ...shared, ...req.companyFilter });
      if (!lead) throw notFound('Lead');
      or.push({ lead: lead._id });
      if (lead.convertedDeal) or.push({ deal: lead.convertedDeal });
      const c = lead.contact || lead.convertedContact;
      if (c) contacts.add(String(c));
      to = lead;
    }
    if (req.query.contact) {
      const c = await Contact.findOne({ _id: req.query.contact, ...scope });
      if (!c) throw notFound('Contact');
      contacts.add(String(c._id));
      to = c;
    }
    for (const c of contacts) or.push({ contact: c });
    if (!or.length) throw badRequest('Pass a lead, deal or contact');
    const data = await Message.find({ $or: or, channel: { $in: ['email', 'whatsapp', 'sms'] }, status: { $nin: ['cancelled', 'skipped'] } }).sort('scheduledAt').limit(300).populate(msgPop);
    res.json({ data, to: { email: to.email, phone: to.phone, whatsapp: to.whatsapp, name: [to.firstName, to.lastName].filter(Boolean).join(' ') } });
  }),
);

/** Upload one file to attach to an email (base64 JSON, up to 3 MB so it fits serverless request limits). */
router.post(
  '/attachments',
  authorize('messages', 'create'),
  asyncHandler(async (req, res) => {
    const input = z.object({ name: z.string().min(1).max(200), type: z.string().max(120).optional(), data: z.string().min(1), lead: z.string().optional(), deal: z.string().optional(), contact: z.string().optional() }).parse(req.body);
    const buf = Buffer.from(input.data.replace(/^data:[^,]*,/, ''), 'base64');
    if (!buf.length) throw badRequest('The file is empty');
    if (buf.length > MAX_ATTACHMENT_BYTES) throw badRequest('Files can be up to 3 MB each. Compress the PDF or share a link instead.');
    const doc = await Attachment.create({ name: input.name, type: input.type || 'application/octet-stream', size: buf.length, data: buf, lead: input.lead, deal: input.deal, contact: input.contact, firm: req.company?._id, createdBy: req.user._id });
    res.status(201).json({ _id: doc._id, name: doc.name, type: doc.type, size: doc.size });
  }),
);

router.get(
  '/attachments/:id',
  authorize('messages', 'read'),
  asyncHandler(async (req, res) => {
    const doc = await Attachment.findById(req.params.id).select('+data');
    if (!doc) throw notFound('File');
    res.set('Content-Type', doc.type);
    res.set('Content-Disposition', `attachment; filename="${doc.name.replace(/["\\\r\n]/g, '_')}"`);
    res.send(doc.data);
  }),
);

/**
 * Compose a message (sent now, or scheduled). Also logs messages handled outside the CRM:
 * direction 'inbound' records a reply received (pasted in), and via 'app' records a WhatsApp
 * sent from the phone app, so the conversation stays complete either way.
 */
router.post(
  '/',
  authorize('messages', 'create'),
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        channel: z.enum(CHANNELS),
        to: z.string().optional(),
        subject: z.string().optional(),
        body: z.string().min(1),
        scheduledAt: z.coerce.date().optional(),
        lead: z.string().optional(),
        contact: z.string().optional(),
        account: z.string().optional(),
        deal: z.string().optional(),
        firm: z.string().optional(),
        attachments: z.array(z.string()).max(10).optional(),
        direction: z.enum(['outbound', 'inbound']).default('outbound'),
        via: z.enum(['crm', 'app']).default('crm'),
      })
      .parse(req.body);
    const { attachments: ids = [], direction, via, ...rest } = input;
    if (direction === 'outbound' && (!rest.to || rest.to.length < 3)) throw badRequest('Who is it to?');
    // Fill in the links so the message shows on the lead, the deal and the contact.
    if (rest.deal && (!rest.contact || !rest.account)) {
      const d = await Deal.findById(rest.deal).select('contact account lead');
      rest.contact ||= d?.contact && String(d.contact);
      rest.account ||= d?.account && String(d.account);
      rest.lead ||= d?.lead && String(d.lead);
    }
    if (rest.lead && !rest.contact) {
      const l = await Lead.findById(rest.lead).select('contact account');
      rest.contact ||= l?.contact && String(l.contact);
      rest.account ||= l?.account && String(l.account);
    }
    const files = ids.length ? await Attachment.find({ _id: { $in: ids } }).select('name type size') : [];
    const attachments = files.map((f) => ({ attachment: f._id, name: f.name, type: f.type, size: f.size }));
    if (attachments.length && rest.channel !== 'email') throw badRequest('Attachments can be sent by email');
    const firm = resolveCompanyForCreate(req, rest.firm);
    if (direction === 'inbound' || via === 'app') {
      const msg = await Message.create({
        ...rest, firm, attachments, direction, manual: true, createdBy: req.user._id, scheduledAt: new Date(), sentAt: new Date(),
        status: direction === 'inbound' ? 'delivered' : 'sent', provider: via === 'app' ? 'phone app' : 'logged', from: direction === 'inbound' ? rest.to : undefined, to: direction === 'inbound' ? undefined : rest.to,
      });
      if (direction === 'inbound') await cancelPendingFor({ lead: rest.lead, contact: rest.contact });
      return res.status(201).json(await Message.findById(msg._id).populate(msgPop));
    }
    const msg = await Message.create({ ...rest, firm, attachments, createdBy: req.user._id, scheduledAt: rest.scheduledAt || new Date() });
    if (msg.scheduledAt <= new Date()) await processDueMessages(5);
    const sent = await Message.findById(msg._id).populate(msgPop);
    if (attachments.length && rest.deal && sent.status === 'sent') await autoTick(rest.deal, 'email_attachment', req.user);
    res.status(201).json(sent);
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
