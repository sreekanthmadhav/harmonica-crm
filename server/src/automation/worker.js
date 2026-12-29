import { Message, Automation, Subscription } from '../models/index.js';
import { deliver } from '../integrations/index.js';
import { emit } from '../services/events.js';
import { runEscalations } from '../services/handoffs.js';

/** Send every queued message that is due. Safe to run from several processes: each message is claimed atomically. */
export async function processDueMessages(limit = 50) {
  let processed = 0;
  for (let i = 0; i < limit; i += 1) {
    const msg = await Message.findOneAndUpdate(
      { status: 'queued', scheduledAt: { $lte: new Date() } },
      { status: 'sending' },
      { new: true, sort: { scheduledAt: 1 } },
    );
    if (!msg) break;
    try {
      const res = await deliver(msg);
      Object.assign(msg, { status: 'sent', sentAt: new Date(), provider: res.provider, providerMessageId: res.providerMessageId, simulated: res.simulated });
      if (msg.automation) await Automation.updateOne({ _id: msg.automation }, { $inc: { 'stats.sent': 1 } });
    } catch (err) {
      Object.assign(msg, { status: 'failed', error: err.message });
      if (msg.automation) await Automation.updateOne({ _id: msg.automation }, { $inc: { 'stats.failed': 1 } });
    }
    await msg.save();
    processed += 1;
  }
  return processed;
}

/** Fire subscription.renewal_due once per renewal date, 30 days ahead. */
export async function checkRenewals(daysAhead = 30) {
  const horizon = new Date(Date.now() + daysAhead * 86_400_000);
  const due = await Subscription.find({
    status: { $in: ['active', 'trial'] },
    renewalDate: { $lte: horizon, $gte: new Date() },
  }).populate('account').populate('firm');
  let fired = 0;
  for (const sub of due) {
    if (sub.renewalNotifiedFor && sub.renewalNotifiedFor.getTime() === sub.renewalDate.getTime()) continue;
    sub.renewalNotifiedFor = sub.renewalDate;
    await sub.save();
    emit('subscription.renewal_due', { kind: 'subscription', record: sub });
    fired += 1;
  }
  return fired;
}

export function startWorker(tickMs) {
  let running = false;
  let lastRenewalCheck = 0;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await processDueMessages();
      await runEscalations();
      if (Date.now() - lastRenewalCheck > 6 * 3_600_000) {
        lastRenewalCheck = Date.now();
        await checkRenewals();
      }
    } catch (err) {
      console.error('worker error', err.message);
    } finally {
      running = false;
    }
  };
  const handle = setInterval(tick, tickMs);
  setTimeout(tick, 2000);
  return () => clearInterval(handle);
}
