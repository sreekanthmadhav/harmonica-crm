import { Automation, Message, Activity, Contact, Lead, Account } from '../models/index.js';
import { events, track } from '../services/events.js';
import { renderTemplate } from '../utils/template.js';
import { TRIGGER_EVENTS } from '../models/Automation.js';

/** Equality / list-membership check of automation conditions against a record. */
export function matchesConditions(conditions = {}, record = {}) {
  return Object.entries(conditions).every(([key, expected]) => {
    if (expected === '' || expected == null) return true;
    const actual = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), record);
    if (Array.isArray(expected)) {
      return Array.isArray(actual) ? actual.some((a) => expected.includes(a)) : expected.includes(actual);
    }
    if (Array.isArray(actual)) return actual.includes(expected);
    return String(actual) === String(expected);
  });
}

/** Work out who a follow-up goes to, and whether they have opted in to that channel. */
async function resolveRecipient(kind, record, channel) {
  let person = null;
  let refs = {};
  if (kind === 'lead') {
    person = record;
    refs = { lead: record._id };
  } else if (kind === 'deal') {
    person = record.contact?._id ? record.contact : record.contact ? await Contact.findById(record.contact) : null;
    if (!person && record.lead) person = await Lead.findById(record.lead);
    refs = { deal: record._id, account: record.account?._id || record.account, contact: person?._id };
  } else if (kind === 'subscription') {
    person = await Contact.findOne({ account: record.account?._id || record.account }).sort({ decisionRole: 1 });
    refs = { account: record.account?._id || record.account, contact: person?._id };
  }
  if (!person) return { refs, to: null, reason: 'No contact person' };
  const to = channel === 'email' ? person.email : channel === 'whatsapp' ? person.whatsapp || person.phone : channel === 'sms' ? person.phone : person.linkedin;
  if (!to) return { refs, to: null, person, reason: `No ${channel} address` };
  if (person.consent && person.consent[channel] === false) return { refs, to, person, reason: `No ${channel} consent` };
  return { refs, to, person };
}

async function templateData(kind, record, person, user) {
  const plain = typeof record.toObject === 'function' ? record.toObject({ virtuals: true }) : record;
  let account = plain.account;
  if (account && !account.name) account = await Account.findById(account).lean();
  const p = person ? (typeof person.toObject === 'function' ? person.toObject({ virtuals: true }) : person) : {};
  return {
    [kind]: plain,
    record: plain,
    contact: { ...p, firstName: p.firstName || 'there', name: p.name || [p.firstName, p.lastName].filter(Boolean).join(' ') },
    company: account?.name || plain.company || '',
    account: account || {},
    owner: user ? { name: user.name, phone: user.phone, email: user.email, title: user.title } : {},
  };
}

/** Run one automation for one record: queue each step's message or task. */
export async function runAutomation(automation, { kind, record, user }) {
  const now = Date.now();
  let queued = 0;
  for (const [i, step] of automation.steps.entries()) {
    const when = new Date(now + (step.delayMinutes || 0) * 60_000);
    const { refs, to, person, reason } = await resolveRecipient(kind, record, step.channel);
    const data = await templateData(kind, record, person, user);
    if (step.action === 'create_task') {
      await Activity.create({
        firm: record.firm?._id || record.firm,
        type: step.channel === 'whatsapp' ? 'whatsapp' : 'task',
        subject: renderTemplate(step.subject || step.body, data),
        notes: renderTemplate(step.body, data),
        dueAt: when,
        owner: record.owner?._id || record.owner,
        automation: automation._id,
        system: true,
        ...refs,
      });
      queued += 1;
      continue;
    }
    await Message.create({
      firm: record.firm?._id || record.firm,
      channel: step.channel,
      to,
      subject: renderTemplate(step.subject, data),
      body: renderTemplate(step.body, data),
      status: reason ? 'skipped' : 'queued',
      error: reason,
      scheduledAt: when,
      automation: automation._id,
      stepIndex: i,
      createdBy: user?._id,
      ...refs,
    });
    if (!reason) queued += 1;
  }
  await Automation.updateOne({ _id: automation._id }, { $inc: { 'stats.triggered': 1 } });
  return queued;
}

export async function handleEvent(event, { kind, record, user, changes = {} }) {
  const firm = record.firm?._id || record.firm;
  // An automation runs for records of its own company (or for every company if it has none).
  const automations = await Automation.find({ active: true, 'trigger.event': event, $or: [{ firm }, { firm: null }] });
  const subject = { ...(record.toObject ? record.toObject() : record), ...changes };
  for (const automation of automations) {
    if (!matchesConditions(automation.trigger.conditions, subject)) continue;
    try {
      await runAutomation(automation, { kind, record, user });
    } catch (err) {
      console.error(`Automation "${automation.name}" failed:`, err.message);
    }
  }
}

/** Cancel pending automated messages for a person who replied (stopOnReply). */
export async function cancelPendingFor({ lead, contact }) {
  const or = [];
  if (lead) or.push({ lead });
  if (contact) or.push({ contact });
  if (!or.length) return 0;
  const stoppable = await Automation.find({ stopOnReply: true }).distinct('_id');
  const res = await Message.updateMany(
    { status: 'queued', automation: { $in: stoppable }, $or: or },
    { status: 'cancelled', error: 'Recipient replied' },
  );
  return res.modifiedCount;
}

export function registerAutomationListeners() {
  for (const event of TRIGGER_EVENTS) {
    events.on(event, (payload) => {
      track(handleEvent(event, payload).catch((err) => console.error('automation error', err)));
    });
  }
}
