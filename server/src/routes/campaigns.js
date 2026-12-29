import { Router } from 'express';
import { Campaign, Lead, Message, Deal } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { makeCrudRouter } from './crud.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { renderTemplate } from '../utils/template.js';
import { publish } from '../integrations/index.js';

const router = Router();

function audienceFilter(campaign) {
  const f = { firm: campaign.firm, status: { $nin: ['unqualified', 'converted'] } };
  const a = campaign.audience || {};
  if (a.industries?.length) f.industry = { $in: a.industries };
  if (a.leadStatuses?.length) f.status = { $in: a.leadStatuses };
  if (a.tags?.length) f.tags = { $in: a.tags };
  return f;
}

router.get(
  '/:id/audience',
  authorize('campaigns', 'read'),
  asyncHandler(async (req, res) => {
    const campaign = await Campaign.findOne({ _id: req.params.id, ...req.companyFilter });
    if (!campaign) throw notFound('Campaign');
    const count = await Lead.countDocuments(audienceFilter(campaign));
    res.json({ count });
  }),
);

/**
 * Launch: email / WhatsApp campaigns queue one message per opted-in lead;
 * social campaigns publish one post through the channel adapter.
 */
router.post(
  '/:id/launch',
  authorize('campaigns', 'update'),
  asyncHandler(async (req, res) => {
    const campaign = await Campaign.findOne({ _id: req.params.id, ...req.companyFilter });
    if (!campaign) throw notFound('Campaign');
    if (!campaign.content?.body) throw badRequest('Add the message content before launching');
    if (['running', 'completed'].includes(campaign.status)) throw badRequest(`Campaign is already ${campaign.status}`);

    if (['linkedin', 'facebook', 'instagram'].includes(campaign.channel)) {
      const result = await publish(campaign.channel, { text: campaign.content.body, mediaUrl: campaign.content.mediaUrl });
      campaign.status = 'completed';
      campaign.metrics.sent += 1;
      await campaign.save();
      return res.json({ campaign, published: result });
    }
    if (!['email', 'whatsapp', 'sms'].includes(campaign.channel)) throw badRequest('This campaign type is tracked manually');

    const leads = await Lead.find(audienceFilter(campaign));
    let queued = 0;
    let skipped = 0;
    for (const lead of leads) {
      const to = campaign.channel === 'email' ? lead.email : lead.whatsapp || lead.phone;
      const consent = lead.consent?.[campaign.channel] !== false;
      if (!to || !consent) {
        skipped += 1;
        continue;
      }
      const data = { contact: { firstName: lead.firstName, name: lead.name }, company: lead.company, lead: lead.toObject({ virtuals: true }) };
      await Message.create({
        firm: campaign.firm,
        channel: campaign.channel,
        to,
        subject: renderTemplate(campaign.content.subject, data),
        body: renderTemplate(campaign.content.body, data),
        campaign: campaign._id,
        lead: lead._id,
        createdBy: req.user._id,
        scheduledAt: campaign.startDate && campaign.startDate > new Date() ? campaign.startDate : new Date(),
      });
      queued += 1;
    }
    campaign.status = 'running';
    campaign.metrics.sent += queued;
    await campaign.save();
    res.json({ campaign, queued, skipped });
  }),
);

/**
 * What each campaign brought in, judged by sales rather than opens: leads, deals started,
 * deals won and the first-year value won. Worked out live from the leads that carry the campaign.
 */
router.get(
  '/results',
  authorize('campaigns', 'read'),
  asyncHandler(async (req, res) => {
    const leads = await Lead.find({ ...req.companyFilter, campaign: { $ne: null } }).select('campaign').lean();
    const byLead = new Map(leads.map((l) => [String(l._id), String(l.campaign)]));
    const deals = await Deal.find({ lead: { $in: leads.map((l) => l._id) } }).select('lead stage firstYearValue').lean();
    const out = {};
    const row = (c) => (out[c] ||= { leads: 0, deals: 0, won: 0, wonValue: 0 });
    for (const l of leads) row(String(l.campaign)).leads += 1;
    for (const d of deals) {
      const r = row(byLead.get(String(d.lead)));
      r.deals += 1;
      if (d.stage === 'won') { r.won += 1; r.wonValue += d.firstYearValue || 0; }
    }
    res.json(out);
  }),
);

makeCrudRouter({
  Model: Campaign,
  resource: 'campaigns',
  router,
  ownerScoped: false,
  populate: [{ path: 'owner', select: 'name avatarColor' }],
  searchFields: ['name', 'objective'],
  filterFields: ['status', 'channel', 'type'],
  defaultSort: '-startDate',
});


export default router;
