import { User, Lead, Account, Contact, Product, Deal, Activity, Subscription, Campaign, Automation, Message } from '../models/index.js';
import * as D from './data.js';

const day = 86_400_000;
const ago = (n) => new Date(Date.now() - n * day);

export async function seedDatabase({ force = false } = {}) {
  if (!force && (await User.countDocuments())) return { skipped: true };
  await Promise.all([User, Lead, Account, Contact, Product, Deal, Activity, Subscription, Campaign, Automation, Message].map((M) => M.deleteMany({})));

  // Users (managers first so reports can point at them)
  const U = {};
  for (const u of D.users) {
    const { key, manager, ...rest } = u;
    const user = new User({ ...rest, manager: manager ? U[manager]._id : undefined });
    await user.setPassword(D.DEMO_PASSWORD);
    await user.save();
    U[key] = user;
  }

  const products = await Product.insertMany(D.products);
  const P = Object.fromEntries(products.map((p) => [p.sku, p]));

  const A = {};
  for (const a of D.accounts) {
    const { city, owner, ...rest } = a;
    A[a.name] = await Account.create({ ...rest, address: { city, state: ['Mysuru', 'Bengaluru'].includes(city) ? 'Karnataka' : city === 'Hosur' ? 'Tamil Nadu' : 'Kerala', country: 'India' }, owner: U[owner]._id, createdBy: U.admin._id });
  }

  const C = {};
  for (const [acc, firstName, lastName, title, decisionRole] of D.contacts) {
    const slug = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, '');
    const n = Object.keys(C).length;
    const contact = await Contact.create({
      account: A[acc]._id, firstName, lastName, title, decisionRole,
      email: `${slug}@example.com`, phone: `+91 98470 ${String(10000 + n * 1371).slice(0, 5)}`,
      whatsapp: `+91 98470 ${String(10000 + n * 1371).slice(0, 5)}`,
      consent: { email: true, whatsapp: n % 2 === 0 }, owner: A[acc].owner, createdBy: U.admin._id,
    });
    C[acc] = C[acc] || contact;
  }

  const campaigns = [];
  for (const c of D.campaigns) {
    const { startOffset, ...rest } = c;
    campaigns.push(await Campaign.create({ ...rest, startDate: new Date(Date.now() + startOffset * day), endDate: new Date(Date.now() + (startOffset + 21) * day), owner: U.marketing._id, createdBy: U.marketing._id }));
  }

  const leads = [];
  for (const [i, l] of D.makeLeads().entries()) {
    const { owner, daysAgo, ...rest } = l;
    const campaign = rest.source === 'email_campaign' ? campaigns[0]._id : rest.source === 'expo' ? campaigns[1]._id : rest.source === 'linkedin' ? campaigns[2]._id : undefined;
    const lead = await Lead.create({ ...rest, campaign, owner: U[owner]._id, createdBy: U.marketing._id, nextFollowUpAt: ['new', 'contacted', 'qualified'].includes(rest.status) ? new Date(Date.now() + ((i % 5) - 1) * day) : undefined });
    await Lead.collection.updateOne({ _id: lead._id }, { $set: { createdAt: ago(daysAgo) } });
    leads.push(lead);
  }

  // Two leads that already became customers
  for (const [i, acc] of [[2, 'Periyar Institute of Technology'], [13, 'Lakeview Mall']]) {
    await Lead.updateOne({ _id: leads[i]._id }, { $set: { status: 'converted', convertedAt: ago(30), convertedAccount: A[acc]._id }, $unset: { nextFollowUpAt: 1 } });
  }

  const deals = [];
  for (const [name, acc, stage, owner, daysToClose, items, useCases, nextStep, lostReason] of D.deals) {
    const account = A[acc];
    const closeDate = new Date(Date.now() + daysToClose * day);
    const deal = new Deal({
      name, account: account._id, contact: C[acc]?._id, stage, owner: U[owner]._id, createdBy: U[owner]._id,
      expectedCloseDate: closeDate, useCases, nextStep, lostReason,
      source: ['referral', 'website', 'expo', 'linkedin', 'cold_call'][deals.length % 5],
      sites: account.sites.length || 1,
      items: items.map(([sku, quantity, discountPct = 0]) => ({ product: P[sku]._id, name: P[sku].name, type: P[sku].type, quantity, unitPrice: P[sku].price, discountPct, billingCycle: P[sku].billingCycle })),
      stageHistory: [{ stage: 'discovery', at: ago(90), by: U[owner]._id }, ...(stage !== 'discovery' ? [{ stage, at: ago(Math.max(1, -daysToClose)), by: U[owner]._id }] : [])],
    });
    await deal.save();
    const closedAt = daysToClose < 0 ? closeDate : undefined;
    await Deal.collection.updateOne({ _id: deal._id }, { $set: { createdAt: ago(60 + (deals.length % 30)), ...(stage === 'won' ? { wonAt: closedAt, stageChangedAt: closedAt } : {}), ...(stage === 'lost' ? { lostAt: closedAt, stageChangedAt: closedAt } : {}) } });
    deals.push(await Deal.findById(deal._id));
  }

  // Subscriptions for won deals (+ one past due, one renewing soon)
  for (const deal of deals.filter((d) => d.stage === 'won')) {
    for (const item of deal.items.filter((i) => i.billingCycle !== 'one_time')) {
      const months = { monthly: 1, quarterly: 3, yearly: 12 }[item.billingCycle];
      const start = deal.wonAt;
      const renewal = new Date(start);
      renewal.setMonth(renewal.getMonth() + months);
      await Subscription.create({
        account: deal.account, deal: deal._id, product: item.product, planName: item.name, devices: item.quantity,
        mrr: Math.round((item.quantity * item.unitPrice * (1 - item.discountPct / 100)) / months),
        billingCycle: item.billingCycle, startDate: start, renewalDate: renewal, owner: deal.owner, createdBy: U.admin._id,
      });
    }
  }
  await Subscription.create({ account: A['Periyar Institute of Technology']._id, planName: 'Harmonica Cloud: Standard (legacy hostel meters)', devices: 8, mrr: 2400, billingCycle: 'yearly', startDate: ago(340), renewalDate: new Date(Date.now() + 25 * day), owner: U.support._id, createdBy: U.admin._id });
  await Subscription.create({ account: A['Lakeview Mall']._id, planName: 'Continuous energy audit (per site)', devices: 1, mrr: 15000, billingCycle: 'monthly', startDate: ago(100), renewalDate: ago(5), status: 'past_due', owner: U.support._id, createdBy: U.admin._id });

  // Activities
  const acts = [];
  const openDeals = deals.filter((d) => !['won', 'lost'].includes(d.stage));
  openDeals.forEach((d, i) => {
    acts.push({ type: ['call', 'meeting', 'site_visit', 'demo'][i % 4], subject: d.nextStep || `Follow up: ${d.name}`, dueAt: new Date(Date.now() + ((i % 6) - 2) * day + 3600_000 * (10 + i)), deal: d._id, account: d.account, contact: d.contact, owner: d.owner, priority: i % 3 === 0 ? 'high' : 'normal' });
    acts.push({ type: 'note', subject: 'Discovery notes', notes: 'Pain: demand penalties and unplanned DG usage. Decision in this quarter. Wants HAI demo.', done: true, deal: d._id, account: d.account, owner: d.owner, dueAt: ago(10 + i) });
  });
  leads.slice(0, 14).forEach((l, i) => {
    acts.push({ type: i % 2 ? 'call' : 'whatsapp', subject: `${i % 2 ? 'Call' : 'WhatsApp'} ${l.firstName} at ${l.company}`, dueAt: new Date(Date.now() + ((i % 4) - 1) * day), lead: l._id, owner: l.owner, done: i % 5 === 4 });
  });
  acts.push({ type: 'meeting', subject: 'Weekly pipeline review with BDMs', dueAt: new Date(Date.now() + 2 * 3600_000), owner: U.director._id, priority: 'high' });
  acts.push({ type: 'call', subject: 'Approve partner pricing for GreenGrid', dueAt: ago(1), deal: deals[8]._id, account: deals[8].account, owner: U.director._id });
  for (const a of acts) await Activity.create({ ...a, createdBy: a.owner });

  // Automations
  const autos = await Automation.insertMany(D.automations.map((a, i) => ({ ...a, createdBy: U.marketing._id, stats: { triggered: [9, 24, 7, 3, 2][i] ?? 0, sent: [17, 61, 10, 5, 2][i] ?? 0, failed: [0, 2, 1, 0, 0][i] ?? 0 } })));

  // A sample of past follow-up messages
  const msgs = leads.slice(0, 10).map((l, i) => ({
    channel: i % 3 === 0 ? 'whatsapp' : 'email', to: i % 3 === 0 ? l.phone : l.email,
    subject: i % 3 === 0 ? undefined : `Thanks for your interest in Harmonica, ${l.firstName}`,
    body: `Hi ${l.firstName}, thanks for reaching out about energy monitoring at ${l.company}.`,
    status: i === 7 ? 'failed' : 'sent', error: i === 7 ? 'Mailbox unavailable' : undefined, simulated: true, provider: 'simulated',
    scheduledAt: ago(i + 1), sentAt: ago(i + 1), automation: autos[0]._id, lead: l._id,
  }));
  msgs.push({ channel: 'email', to: leads[3].email, subject: 'A 30-day Harmonica pilot', body: 'Following up on the pilot…', status: 'queued', scheduledAt: new Date(Date.now() + 2 * day), automation: autos[1]._id, lead: leads[3]._id });
  await Message.insertMany(msgs);

  const counts = {
    users: await User.countDocuments(), products: products.length, accounts: Object.keys(A).length,
    contacts: await Contact.countDocuments(), leads: leads.length, deals: deals.length,
    subscriptions: await Subscription.countDocuments(), activities: acts.length, campaigns: campaigns.length, automations: autos.length,
  };
  return { counts, logins: D.users.map((u) => `  ${u.role.padEnd(10)} ${u.email}`) };
}
