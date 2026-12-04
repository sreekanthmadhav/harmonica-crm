import { Router } from 'express';
import { Lead, Account, Contact, Deal, Activity } from '../models/index.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { makeCrudRouter } from './crud.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { emit } from '../services/events.js';

const router = Router();

/**
 * Convert a qualified lead into Account + Contact (+ optional Deal).
 * Re-uses an existing account with the same name if one exists.
 */
router.post(
  '/:id/convert',
  authorize('leads', 'convert'),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findOne({ _id: req.params.id, ...(await scopeFilter(req.user)), ...req.companyFilter });
    if (!lead) throw notFound('Lead');
    if (lead.status === 'converted') throw badRequest('This lead is already converted');
    const { createDeal = true, dealName, accountId } = req.body || {};
    const owner = lead.owner || req.user._id;

    let account = accountId ? await Account.findById(accountId) : null;
    if (!account && lead.company) {
      account = await Account.findOne({ name: new RegExp(`^${lead.company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    }
    if (!account) {
      account = await Account.create({
        name: lead.company || `${lead.name} (individual)`,
        industry: lead.industry,
        phone: lead.phone,
        email: lead.email,
        address: { city: lead.city, state: lead.state, country: lead.country },
        tags: lead.tags,
        owner,
        createdBy: req.user._id,
      });
    }
    const contact = await Contact.create({
      firstName: lead.firstName,
      lastName: lead.lastName,
      account: account._id,
      title: lead.title,
      email: lead.email,
      phone: lead.phone,
      whatsapp: lead.whatsapp,
      consent: lead.consent,
      owner,
      createdBy: req.user._id,
    });
    let deal = null;
    if (createDeal) {
      deal = await Deal.create({
        firm: lead.firm,
        name: dealName || `${account.name}: ${lead.useCases?.[0] || 'Energy monitoring'}`,
        account: account._id,
        contact: contact._id,
        lead: lead._id,
        source: lead.source,
        useCases: lead.useCases,
        persona: lead.persona,
        devices: lead.estimatedDevices,
        amountOverride: lead.estimatedValue || undefined,
        owner,
        createdBy: req.user._id,
        stageHistory: [{ stage: 'discovery', at: new Date(), by: req.user._id }],
      });
      emit('deal.created', { kind: 'deal', record: deal, user: req.user });
    }
    const before = lead.toObject();
    Object.assign(lead, {
      status: 'converted',
      convertedAt: new Date(),
      convertedAccount: account._id,
      convertedContact: contact._id,
      convertedDeal: deal?._id,
    });
    await lead.save();
    await Activity.updateMany({ lead: lead._id }, { account: account._id, contact: contact._id, ...(deal ? { deal: deal._id } : {}) });
    emit('lead.status_changed', { kind: 'lead', record: lead, before, user: req.user });
    res.json({ lead, account, contact, deal });
  }),
);

makeCrudRouter({
  Model: Lead,
  resource: 'leads',
  kind: 'lead',
  router,
  populate: [{ path: 'owner', select: 'name avatarColor' }, { path: 'campaign', select: 'name' }],
  searchFields: ['firstName', 'lastName', 'company', 'email', 'phone', 'city'],
  filterFields: ['status', 'source', 'industry', 'owner', 'campaign', 'tags'],
});

export default router;
