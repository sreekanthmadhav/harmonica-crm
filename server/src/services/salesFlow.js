import { Account, Contact, Lead, Deal, Activity, Company, Subscription } from '../models/index.js';
import { stagesOf } from '../models/Company.js';
import { emit } from './events.js';
import { refreshAccountStats } from './customers.js';
import { badRequest } from '../utils/httpError.js';
import { announceHandoff, announceHandoffDone } from './handoffs.js';

/**
 * The sales flow in one place (docs/SALES_FLOW.md):
 *   Lead (enquiry) → Account (company) + Contact (person), found or created when the lead is saved
 *   → Start deal → stages with a checklist each → Won / Lost.
 * Every open lead and deal keeps one dated next step, mirrored by one open "next step" task.
 */

const digits = (s) => String(s || '').replace(/[^\d]/g, '').slice(-10);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Matches a stored phone however it was written (+91 98470 11122, 098470-11122…), by its last 10 digits. */
export const phoneRx = (d) => new RegExp(`${d.split('').join('\\D*')}\\D*$`);
const id = (x) => x?._id || x;

/** Find the person by email or phone, anywhere in the group. */
export async function findContact({ email, phone, whatsapp }) {
  const mail = String(email || '').toLowerCase().trim();
  if (mail) {
    const c = await Contact.findOne({ email: mail });
    if (c) return c;
  }
  for (const p of [phone, whatsapp].map(digits).filter((d) => d.length === 10)) {
    const rx = phoneRx(p);
    const c = await Contact.findOne({ $or: [{ phone: rx }, { whatsapp: rx }] });
    if (c) return c;
  }
  return null;
}

/**
 * Make sure a lead has its account (when it names a company) and its contact (always).
 * Re-uses what exists: the contact by email or phone, the account by the contact's account,
 * the returning-customer match, or the same company name. Fills blanks, never overwrites.
 */
export async function ensureAccountAndContact(lead, user) {
  const owner = lead.owner || user?._id;
  let contact = lead.contact ? await Contact.findById(lead.contact) : await findContact(lead);
  let account = lead.account ? await Account.findById(lead.account) : null;
  if (!account && contact?.account) account = await Account.findById(contact.account);
  if (!account && lead.existingAccount) account = await Account.findById(lead.existingAccount);
  const companyName = lead.company?.trim();
  if (!account && companyName) account = await Account.findOne({ name: new RegExp(`^${escape(companyName)}$`, 'i') });
  if (!account && companyName) {
    account = await Account.create({
      name: companyName,
      type: 'prospect',
      industry: lead.industry,
      address: { city: lead.city, state: lead.state, country: lead.country },
      owner,
      createdBy: user?._id,
    });
  }
  if (!contact) {
    contact = await Contact.create({
      firstName: lead.firstName,
      lastName: lead.lastName,
      account: account?._id,
      title: lead.title,
      email: lead.email,
      phone: lead.phone,
      whatsapp: lead.whatsapp,
      consent: lead.consent,
      persona: lead.persona,
      owner,
      createdBy: user?._id,
    });
  } else {
    const fill = {};
    for (const k of ['email', 'phone', 'whatsapp', 'title', 'persona']) if (!contact[k] && lead[k]) fill[k] = lead[k];
    if (!contact.account && account) fill.account = account._id;
    if (Object.keys(fill).length) await Contact.updateOne({ _id: contact._id }, { $set: fill });
  }
  if (String(lead.account || '') !== String(account?._id || '') || String(lead.contact || '') !== String(contact._id)) {
    await Lead.updateOne({ _id: lead._id }, { $set: { account: account?._id, contact: contact._id } });
    lead.account = account?._id;
    lead.contact = contact._id;
  }
  return { account, contact };
}

/**
 * Keep exactly one open "next step" task for a lead or deal, due when its next step is due.
 * Passing no date closes it (a closed lead or deal needs no next step).
 */
export async function syncNextStepTask({ lead, deal, dueAt, subject, owner, firm, user, assignee, note, call }) {
  const ref = deal ? { deal: id(deal) } : { lead: id(lead) };
  const open = await Activity.findOne({ ...ref, role: 'next_step', done: false });
  // A logged call on a handed-over step means it was made: close it (kept in the history) and tell whoever asked.
  // An ordinary next step simply moves on to the new date.
  const made = Boolean(open && call && open.handoff);
  if (made) {
    open.done = true;
    open.outcome = call.outcome;
    await open.save();
    await announceHandoffDone(open, call, user);
  }
  const current = made ? null : open;
  if (!dueAt) {
    if (current) await Activity.updateOne({ _id: current._id }, { $set: { done: true, completedAt: new Date() } });
    return null;
  }
  const record = deal || lead;
  // Edits that do not say who calls keep a handed-over call with the person it was handed to.
  const keep = !assignee && current?.handoff ? current : null;
  const caller = id(assignee) || id(keep?.owner) || id(owner) || id(record.owner) || user?._id;
  // Handed over: someone other than the record's owner makes this call (technical team, manager, CTO, CEO).
  const handoff = Boolean(assignee || keep) && String(caller) !== String(id(record.owner));
  const fields = {
    subject: subject || 'Follow up',
    dueAt,
    owner: caller,
    firm: id(firm) || id(record.firm),
    account: id(record.account) || id(record.convertedAccount),
    contact: id(record.contact) || id(record.convertedContact),
    handoff,
    requestedBy: handoff ? (keep ? keep.requestedBy : user?._id) : undefined,
    escalate: true,
  };
  if (note !== undefined) fields.notes = note || undefined;
  let task;
  const newCaller = !current || String(current.owner) !== String(caller);
  if (current) {
    if (newCaller || new Date(current.dueAt).getTime() !== new Date(dueAt).getTime()) Object.assign(fields, { escalationLevel: 0, escalatedAt: undefined });
    Object.assign(current, fields);
    task = await current.save();
  } else {
    task = await Activity.create({ ...ref, ...fields, type: 'call', role: 'next_step', system: true, createdBy: user?._id });
  }
  if (handoff && newCaller) {
    // Bring the caller (and whoever asked) onto the record so they can open it and log the call.
    const Model = deal ? Deal : Lead;
    await Model.updateOne({ _id: record._id }, { $addToSet: { team: { $each: [caller, user?._id].filter((u) => u && String(u) !== String(id(record.owner))) } } });
    if (String(caller) !== String(user?._id)) await announceHandoff(task, user);
  }
  return task;
}

/** When a deal is won: mark the account as a customer and open subscriptions for its recurring lines. */
export async function onWon(deal, user) {
  await Account.updateOne({ _id: id(deal.account), type: { $ne: 'customer' } }, { type: 'customer' });
  const recurring = deal.items.filter((i) => i.billingCycle !== 'one_time');
  const existing = await Subscription.countDocuments({ deal: deal._id });
  if (existing || !recurring.length || !deal.account) return;
  const start = new Date();
  for (const item of recurring) {
    const months = { monthly: 1, quarterly: 3, yearly: 12 }[item.billingCycle];
    const renewal = new Date(start);
    renewal.setMonth(renewal.getMonth() + months);
    await Subscription.create({
      firm: id(deal.firm),
      account: id(deal.account),
      deal: deal._id,
      product: item.product,
      planName: item.name,
      devices: item.quantity,
      mrr: Math.round((item.quantity * item.unitPrice * (1 - (item.discountPct || 0) / 100)) / months),
      billingCycle: item.billingCycle,
      startDate: start,
      renewalDate: renewal,
      owner: id(deal.owner),
      createdBy: user._id,
    });
  }
  await Activity.create({
    firm: id(deal.firm),
    type: 'task',
    subject: `Plan delivery & onboarding for ${deal.name}`,
    dueAt: new Date(Date.now() + 2 * 86_400_000),
    deal: deal._id,
    account: id(deal.account),
    owner: id(deal.owner),
    system: true,
  });
}

/**
 * Move a deal to any stage of its company's pipeline (stages can be skipped, e.g. Site survey
 * straight to Proposal sent, and a lost deal can be reopened). Records history, a timeline note
 * and the events automations listen to.
 */
export async function moveDealStage(deal, stage, { lostReason, user }) {
  const company = deal.firm ? await Company.findById(id(deal.firm)).lean() : null;
  const stages = stagesOf(company);
  if (!stages.some((s) => s.key === stage)) throw badRequest(`Unknown stage "${stage}"`);
  if (deal.stage === stage) return false;
  if (stage === 'lost' && !lostReason && !deal.lostReason) throw badRequest('Please give a reason for losing the deal');
  const before = deal.toObject();
  const label = (k) => stages.find((s) => s.key === k)?.label || k;
  deal.stage = stage;
  if (lostReason) deal.lostReason = lostReason;
  if (before.stage === 'lost' && stage !== 'lost') deal.lostAt = undefined;
  deal.stageHistory.push({ stage, at: new Date(), by: user._id });
  await deal.save();
  await Activity.create({
    firm: id(deal.firm),
    type: 'note',
    subject: `Stage moved: ${label(before.stage)} → ${label(stage)}`,
    deal: deal._id,
    account: id(deal.account),
    owner: user._id,
    createdBy: user._id,
    done: true,
    system: true,
  });
  emit('deal.stage_changed', { kind: 'deal', record: deal, before, user });
  if (['won', 'lost'].includes(stage)) {
    deal.nextStepAt = undefined;
    await deal.save();
    await syncNextStepTask({ deal, dueAt: null });
  }
  if (stage === 'won') {
    const first = company?.delivery?.[0];
    if (first && !deal.delivery?.stage) {
      deal.delivery = { stage: first.key, history: [{ stage: first.key, at: new Date(), by: user._id }] };
      await deal.save();
    }
    await onWon(deal, user);
    emit('deal.won', { kind: 'deal', record: deal, before, user });
  }
  if (['won', 'lost'].includes(stage) || before.stage === 'won') await refreshAccountStats(id(deal.account));
  if (stage === 'lost') emit('deal.lost', { kind: 'deal', record: deal, before, user });
  return true;
}

/** Tick or untick one checklist item of a stage. */
export async function setCheck(deal, stageKey, itemKey, done, user) {
  const company = await Company.findById(id(deal.firm)).lean();
  const stage = stagesOf(company).find((s) => s.key === stageKey);
  if (!stage?.checklist?.some((c) => c.key === itemKey)) throw badRequest('Unknown checklist item');
  const checks = { ...(deal.checks || {}) };
  const row = { ...(checks[stageKey] || {}) };
  if (done) row[itemKey] = { at: new Date(), by: user?._id };
  else delete row[itemKey];
  checks[stageKey] = row;
  deal.checks = checks;
  deal.markModified('checks');
  await deal.save();
  return deal;
}

/** Tick checklist items the CRM can see were done (e.g. an email with an attachment at Proposal). */
export async function autoTick(dealId, auto, user) {
  if (!dealId) return;
  const deal = await Deal.findById(dealId);
  if (!deal) return;
  const company = await Company.findById(id(deal.firm)).lean();
  const stage = stagesOf(company).find((s) => s.key === deal.stage);
  for (const item of stage?.checklist || []) {
    if (item.auto === auto && !deal.checks?.[stage.key]?.[item.key]) await setCheck(deal, stage.key, item.key, true, user);
  }
}

/** Create the deal for a lead (Start deal). Uses the lead's account and contact. */
export async function startDeal(lead, { dealName, user }) {
  const { account, contact } = await ensureAccountAndContact(lead, user);
  const company = await Company.findById(lead.firm).lean();
  const firstStage = stagesOf(company)[0].key;
  const dealKeys = new Set((company?.fields?.deal || []).map((f) => f.key));
  const details = Object.fromEntries(Object.entries(lead.details || {}).filter(([k]) => dealKeys.has(k)));
  const owner = lead.owner || user._id;
  const deal = await Deal.create({
    firm: lead.firm,
    name: dealName || `${account?.name || lead.name}: ${lead.useCases?.[0] || company?.terms?.deal || 'New deal'}`,
    stage: firstStage,
    details,
    account: account?._id,
    contact: contact._id,
    lead: lead._id,
    source: lead.source,
    persona: lead.persona,
    useCases: lead.useCases,
    devices: lead.estimatedDevices,
    amountOverride: lead.estimatedValue || undefined,
    nextStep: 'Discovery call',
    nextStepAt: lead.nextFollowUpAt && lead.nextFollowUpAt > new Date() ? lead.nextFollowUpAt : new Date(Date.now() + 86_400_000),
    owner,
    createdBy: user._id,
    stageHistory: [{ stage: firstStage, at: new Date(), by: user._id }],
  });
  emit('deal.created', { kind: 'deal', record: deal, user });
  return { account, contact, deal };
}

/**
 * Moves existing data onto the simplified flow. Safe to run on every start:
 * - retired lead statuses (Nurturing) become Contacted, in leads, campaign audiences and automations;
 * - pipeline stages get their checklists, and Harmonica gets the new "interested in" options;
 * - every lead gets its account and contact.
 */
export async function migrateSimplifiedFlow({ Campaign, Automation, log = () => {} } = {}) {
  const { LEGACY_LEAD_STATUS, USE_CASES } = await import('../config/pipeline.js');
  const { withChecklists } = await import('../config/checklists.js');
  for (const [from, to] of Object.entries(LEGACY_LEAD_STATUS)) {
    const r = await Lead.updateMany({ status: from }, { $set: { status: to }, $addToSet: { tags: from } });
    if (r.modifiedCount) log(`Moved ${r.modifiedCount} ${from} leads to ${to}`);
    if (Campaign) {
      await Campaign.updateMany({ 'audience.leadStatuses': from }, { $addToSet: { 'audience.leadStatuses': to } });
      await Campaign.updateMany({ 'audience.leadStatuses': from }, { $pull: { 'audience.leadStatuses': from } });
    }
    if (Automation) await Automation.updateMany({ 'trigger.conditions.status': from }, { $set: { 'trigger.conditions.status': to } });
  }
  for (const c of await Company.find().lean()) {
    const set = {};
    const pipeline = withChecklists(c);
    if (pipeline) set.pipeline = pipeline;
    if (c.key === 'harmonica') {
      const extra = USE_CASES.filter((u) => /Temperature|Vibration|Process sensors|VFD/.test(u) && !(c.useCases || []).includes(u));
      if (extra.length) {
        const list = [...(c.useCases || [])];
        const at = list.indexOf('Remote control');
        list.splice(at < 0 ? list.length : at, 0, ...extra);
        set.useCases = list;
      }
    }
    if (Object.keys(set).length) await Company.updateOne({ _id: c._id }, { $set: set });
  }
  let linked = 0;
  for (const lead of await Lead.find({ contact: null }).limit(5000)) {
    if (lead.convertedContact) {
      await Lead.updateOne({ _id: lead._id }, { $set: { contact: lead.convertedContact, account: lead.convertedAccount } });
    } else {
      await ensureAccountAndContact(lead, null);
    }
    linked += 1;
  }
  if (linked) log(`Linked ${linked} leads to their account and contact`);
  // Open deals from before next steps were dated: the earliest open task on the deal becomes its next step.
  let dated = 0;
  for (const deal of await Deal.find({ stage: { $nin: ['won', 'lost'] }, nextStepAt: null }).select('_id nextStep').limit(5000)) {
    const task = await Activity.findOne({ deal: deal._id, done: false, dueAt: { $ne: null } }).sort('dueAt');
    if (!task) continue;
    await Deal.updateOne({ _id: deal._id }, { $set: { nextStepAt: task.dueAt, nextStep: deal.nextStep || task.subject } });
    if (!(await Activity.exists({ deal: deal._id, role: 'next_step', done: false }))) await Activity.updateOne({ _id: task._id }, { $set: { role: 'next_step' } });
    dated += 1;
  }
  if (dated) log(`Gave ${dated} open deals a dated next step from their open tasks`);
}
