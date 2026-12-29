import { Activity, Notification, User, Lead, Deal } from '../models/index.js';
import { ROLES } from '../config/roles.js';
import { HANDOFF_RULES } from '../config/handoffs.js';
import { deliver } from '../integrations/index.js';

/**
 * Handing a call up the team, and making sure it is made.
 *
 *   Sales logs a call and picks who makes the next one (their manager, the technical team, the CTO, the CEO).
 *   → that person gets a bell alert and an email, and the call sits in their My day on that date.
 *   → if it is not made: after HANDOFF_RULES.remindAfterHours the caller and the person who asked are told;
 *     after escalateAfterHours their managers are told that the customer may be lost.
 *   → when the call is logged, the person who asked is told what happened.
 *
 * "Made" means someone logged a call on the lead or deal (Log call closes the open next step).
 */

const id = (x) => x?._id || x;
const HOUR = 3_600_000;

export const roleLabel = (u) => (u?.title || ROLES[u?.role]?.label || '');
export const who = (u) => (u ? `${u.name}${roleLabel(u) ? ` (${roleLabel(u)})` : ''}` : 'someone');

function appUrl(path) {
  const base = (process.env.APP_URL || String(process.env.CLIENT_ORIGIN || '').split(',')[0] || '').replace(/\/$/, '');
  return base ? `${base}${path}` : path;
}

const when = (d) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** One alert per person: saved for the bell, and emailed (simulated until SMTP is set up). */
export async function notify(userIds, data) {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return [];
  const users = await User.find({ _id: { $in: ids }, active: true }).select('name email');
  const out = [];
  for (const u of users) {
    const n = await Notification.create({ ...data, user: u._id });
    try {
      if (u.email) {
        await deliver({ channel: 'email', to: u.email, subject: data.title, body: `${data.body || ''}\n\nOpen in the CRM: ${appUrl(data.link || '/')}` });
        n.emailedAt = new Date();
        await n.save();
      }
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') console.error('alert email failed', err.message);
    }
    out.push(n);
  }
  return out;
}

async function recordOf(task) {
  if (task.deal) {
    const d = await Deal.findById(id(task.deal)).populate('account', 'name').populate('contact', 'firstName lastName phone').lean();
    return d && { kind: 'deal', doc: d, name: d.name, customer: d.account?.name || d.name, link: `/deals/${d._id}` };
  }
  if (task.lead) {
    const l = await Lead.findById(id(task.lead)).lean();
    const person = [l?.firstName, l?.lastName].filter(Boolean).join(' ');
    return l && { kind: 'lead', doc: l, name: `${person}${l.company ? `, ${l.company}` : ''}`, customer: l.company || person, link: `/leads/${l._id}` };
  }
  return null;
}

/** Tell the person a call was handed to them. */
export async function announceHandoff(task, by) {
  const rec = await recordOf(task);
  if (!rec) return;
  await notify([task.owner], {
    kind: 'handoff', severity: 'info', from: id(by), activity: task._id, lead: id(task.lead), deal: id(task.deal), link: rec.link,
    title: `${by?.name || 'A colleague'} asked you to call ${rec.customer} on ${when(task.dueAt)}`,
    body: [`${who(by)} handed you a call: ${task.subject}`, `Customer: ${rec.name}`, `When: ${when(task.dueAt)}`, task.notes ? `Brief: ${task.notes}` : null,
      'Read the history on the record, make the call, then use Log call so everyone sees what happened.'].filter(Boolean).join('\n'),
  });
}

/** Tell the person who asked that the call was made, with what the caller wrote. */
export async function announceHandoffDone(task, call, by) {
  if (!task.requestedBy || String(id(task.requestedBy)) === String(id(by))) return;
  const rec = await recordOf(task);
  if (!rec) return;
  await notify([task.requestedBy], {
    kind: 'handoff_done', severity: 'info', from: id(by), activity: task._id, lead: id(task.lead), deal: id(task.deal), link: rec.link,
    title: `${by?.name || 'Your colleague'} made the call to ${rec.customer}`,
    body: [`${call?.subject || 'Call logged'}`, call?.notes ? `Notes: ${call.notes}` : null].filter(Boolean).join('\n'),
  });
}

/**
 * Alerts for next steps that were not made. Each level is claimed atomically, so running this from
 * several places (worker, cron, API requests) never sends an alert twice.
 */
export async function runEscalations(now = new Date()) {
  const t = now.getTime();
  const sent = { reminded: 0, escalated: 0 };
  const levels = [
    { level: 1, before: new Date(t - HANDOFF_RULES.remindAfterHours * HOUR) },
    { level: 2, before: new Date(t - HANDOFF_RULES.escalateAfterHours * HOUR) },
  ];
  for (const { level, before } of levels) {
    const due = await Activity.find({ role: 'next_step', done: false, escalate: true, dueAt: { $lt: before }, escalationLevel: { $lt: level } }).limit(200);
    for (const cand of due) {
      const task = await Activity.findOneAndUpdate({ _id: cand._id, done: false, escalationLevel: { $lt: level } }, { $set: { escalationLevel: level, escalatedAt: now } }, { new: true });
      if (!task) continue;
      const rec = await recordOf(task);
      if (!rec) continue;
      const [caller, asker] = await Promise.all([User.findById(task.owner).lean(), task.requestedBy ? User.findById(task.requestedBy).lean() : null]);
      const owner = rec.doc.owner && String(rec.doc.owner) !== String(task.owner) ? await User.findById(rec.doc.owner).lean() : null;
      const late = Math.max(1, Math.round((t - new Date(task.dueAt).getTime()) / HOUR));
      const lateText = late >= 48 ? `${Math.round(late / 24)} days` : `${late} hours`;
      const seen = caller?.lastSeenAt ? `${caller.name} last used the CRM ${when(caller.lastSeenAt)}.` : `${caller?.name || 'They'} have not used the CRM yet.`;
      const base = { activity: task._id, lead: id(task.lead), deal: id(task.deal), link: rec.link };
      if (level === 1) {
        await notify([task.owner], { ...base, kind: 'handoff_late', severity: 'warning', title: `Overdue: call ${rec.customer}`,
          body: `${task.subject} was due ${when(task.dueAt)}${asker ? `. ${asker.name} asked you to make it` : ''}. Call now and use Log call, or set a new date with the customer.` });
        await notify([asker?._id, owner?._id].filter((u) => u && String(u) !== String(task.owner)), { ...base, kind: 'handoff_late', severity: 'warning', from: task.owner,
          title: `${caller?.name || 'The caller'} has not called ${rec.customer} yet`,
          body: `${task.subject} was due ${when(task.dueAt)} (${lateText} ago) and no call has been logged. ${seen}` });
        sent.reminded += 1;
      } else {
        // Managers of everyone involved: the caller, the person who asked, and the record owner.
        const people = await User.find({ _id: { $in: [task.owner, asker?._id, owner?._id].filter(Boolean) } }).select('manager').lean();
        const managers = people.map((p) => p.manager).filter(Boolean);
        const told = [...managers, asker?._id, owner?._id].filter((u) => u && String(u) !== String(task.owner));
        await notify(told, { ...base, kind: 'escalation', severity: 'critical', from: task.owner,
          title: `Customer at risk: ${rec.customer} has not been called`,
          body: `${who(caller)} was to make this call on ${when(task.dueAt)}${asker ? `, as ${asker.name} asked` : ''}: ${task.subject}. It is ${lateText} late and no call has been logged. ${seen} Please make sure someone calls today, or we may lose this customer.` });
        await notify([task.owner], { ...base, kind: 'escalation', severity: 'critical', title: `Still not called: ${rec.customer}. Your manager has been told`,
          body: `${task.subject} was due ${when(task.dueAt)}. Call today and use Log call.` });
        sent.escalated += 1;
      }
    }
  }
  return sent;
}

let lastRun = 0;
/** Run the alerts at most every few minutes, from API traffic (hosting without an always-on worker). */
export async function maybeRunEscalations(everyMs = 10 * 60_000) {
  if (process.env.NODE_ENV === 'test' || Date.now() - lastRun < everyMs) return;
  lastRun = Date.now();
  try {
    await runEscalations();
  } catch (err) {
    console.error('escalation check failed', err.message);
  }
}
