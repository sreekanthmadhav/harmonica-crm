import { Router } from 'express';
import { z } from 'zod';
import { Lead, Deal, Activity, User } from '../models/index.js';
import { GROUP_ROLES } from '../config/roles.js';
import { authorize, scopeFilter, recordScope } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { can } from '../config/roles.js';
import { CALL_OUTCOMES, LEAD_STATUSES } from '../config/pipeline.js';
import { emit } from '../services/events.js';
import { moveDealStage, setCheck, syncNextStepTask } from '../services/salesFlow.js';

/**
 * Log call: one form for everything a call changes. Records the call with its outcome and the
 * customer's feedback, ticks checklist items, moves the lead status or deal stage, and sets the
 * next step (which becomes the one open follow-up task). Anyone picking the record up later
 * reads the call history and knows exactly where it stands.
 */
const router = Router();

const schema = z.object({
  lead: z.string().optional(),
  deal: z.string().optional(),
  type: z.enum(['call', 'meeting', 'site_visit', 'demo', 'whatsapp', 'email']).default('call'),
  outcome: z.enum(CALL_OUTCOMES).default('connected'),
  notes: z.string().max(5000).optional(),
  nextStep: z.string().max(200).optional(),
  nextStepAt: z.coerce.date().optional().nullable(),
  // Who makes the next call, when it is handed to someone else (manager, technical team, CTO, CEO).
  nextStepBy: z.string().optional().nullable(),
  // What they need to know before calling.
  handoffNote: z.string().max(1000).optional(),
  leadStatus: z.enum(LEAD_STATUSES.filter((s) => s !== 'converted')).optional(),
  stage: z.string().optional(),
  lostReason: z.string().optional(),
  checks: z.array(z.string()).optional(),
});

const OUTCOME_LABEL = { connected: 'Spoke to them', no_answer: 'No answer', busy: 'Busy', call_back: 'Asked to call back', wrong_number: 'Wrong number' };
const TYPE_LABEL = { call: 'Call', meeting: 'Meeting', site_visit: 'Site visit', demo: 'Demo', whatsapp: 'WhatsApp chat', email: 'Email' };

router.post(
  '/',
  authorize('activities', 'create'),
  asyncHandler(async (req, res) => {
    const input = schema.parse(req.body);
    if (!input.lead === !input.deal) throw badRequest('Log the call on one lead or one deal');
    const scope = { ...(await recordScope(req.user)), ...req.companyFilter };
    const user = req.user;
    const outcomeText = input.type === 'call' ? OUTCOME_LABEL[input.outcome] : TYPE_LABEL[input.type];
    const assigneeFor = async (record) => {
      if (!input.nextStepBy) return null;
      const u = await User.findOne({ _id: input.nextStepBy, active: true });
      if (!u) throw badRequest('Pick someone who is active in the CRM');
      const firm = String(record.firm);
      if (!GROUP_ROLES.includes(u.role) && u.companies?.length && !u.companies.map(String).includes(firm)) throw badRequest(`${u.name} does not work for this company in the CRM`);
      return u;
    };

    if (input.lead) {
      const lead = await Lead.findOne({ _id: input.lead, ...scope });
      if (!lead) throw notFound('Lead');
      const call = await Activity.create({
        firm: lead.firm, type: input.type, subject: `${TYPE_LABEL[input.type]} with ${lead.firstName}: ${outcomeText}`, notes: input.notes, outcome: input.outcome,
        done: true, completedAt: new Date(), lead: lead._id, account: lead.account, contact: lead.contact, owner: user._id, createdBy: user._id,
      });
      const before = lead.toObject();
      let status = input.leadStatus;
      // Speaking to a new lead makes it Contacted without anyone having to remember.
      if (!status && lead.status === 'new' && input.outcome === 'connected') status = 'contacted';
      if (status && status !== lead.status && can(user.role, 'leads', 'update')) lead.status = status;
      if (input.nextStepAt !== undefined) lead.nextFollowUpAt = input.nextStepAt || undefined;
      const closed = ['unqualified', 'converted'].includes(lead.status);
      const assignee = closed ? null : await assigneeFor(lead);
      lead.nextStepBy = assignee && String(assignee._id) !== String(lead.owner) ? assignee._id : undefined;
      await lead.save();
      await syncNextStepTask({ lead, dueAt: closed ? null : lead.nextFollowUpAt, subject: input.nextStep || `Follow up ${lead.firstName}${lead.company ? ` (${lead.company})` : ''}`, user, assignee, note: input.handoffNote, call });
      if (before.status !== lead.status) emit('lead.status_changed', { kind: 'lead', record: lead, before, user });
      return res.status(201).json({ call, lead });
    }

    const deal = await Deal.findOne({ _id: input.deal, ...scope });
    if (!deal) throw notFound('Deal');
    const call = await Activity.create({
      firm: deal.firm, type: input.type, subject: `${TYPE_LABEL[input.type]}: ${outcomeText}`, notes: input.notes, outcome: input.outcome,
      done: true, completedAt: new Date(), deal: deal._id, account: deal.account, contact: deal.contact, owner: user._id, createdBy: user._id,
    });
    const canEdit = can(user.role, 'deals', 'update');
    if (canEdit) {
      for (const item of input.checks || []) await setCheck(deal, deal.stage, item, true, user);
      if (input.stage && input.stage !== deal.stage) await moveDealStage(deal, input.stage, { lostReason: input.lostReason, user });
      const open = !['won', 'lost'].includes(deal.stage);
      if (input.nextStep !== undefined) deal.nextStep = input.nextStep;
      if (input.nextStepAt !== undefined) deal.nextStepAt = input.nextStepAt || undefined;
      if (!open) deal.nextStepAt = undefined;
      const assignee = open ? await assigneeFor(deal) : null;
      deal.nextStepBy = assignee && String(assignee._id) !== String(deal.owner) ? assignee._id : undefined;
      await deal.save();
      await syncNextStepTask({ deal, dueAt: open ? deal.nextStepAt : null, subject: `${deal.nextStep || 'Next step'}: ${deal.name}`, user, assignee, note: input.handoffNote, call });
    }
    res.status(201).json({ call, deal });
  }),
);

export default router;
