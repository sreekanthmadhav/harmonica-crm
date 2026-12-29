import { User, Lead, Account, Contact, Product, Deal, Activity, Subscription, Campaign, Automation, Message, Company, CallScript } from '../models/index.js';
import { createCompanies, addStarterScripts } from './companies.js';
import { matchExistingCustomer, refreshAccountStats } from '../services/customers.js';
import * as D from './data.js';

const day = 86_400_000;
const ago = (n) => new Date(Date.now() - n * day);

export async function seedDatabase({ force = false } = {}) {
  if (!force && (await User.countDocuments())) return { skipped: true };
  await Promise.all([User, Lead, Account, Contact, Product, Deal, Activity, Subscription, Campaign, Automation, Message, Company].map((M) => M.deleteMany({})));

  const CO = await createCompanies({ Company, Product }, { demoPrices: true, skipProductsFor: ['harmonica'] });
  const H = CO.harmonica._id;
  const COMPANY_ACCESS = { bdm: ['harmonica', 'kabani'], bdm2: ['harmonica', 'oneiq', 'eventribe'], sales1: ['harmonica'], sales2: ['harmonica'], sales3: ['harmonica', 'oneiq'], cto: ['harmonica'], tech1: ['harmonica'] };

  // Users (managers first so reports can point at them)
  const U = {};
  for (const u of D.users) {
    const { key, manager, ...rest } = u;
    const user = new User({ ...rest, manager: manager ? U[manager]._id : undefined, companies: (COMPANY_ACCESS[key] || []).map((k) => CO[k]._id) });
    await user.setPassword(D.DEMO_PASSWORD);
    await user.save();
    U[key] = user;
  }

  const products = await Product.insertMany(D.products.map((p) => ({ ...p, firm: H })));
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
    campaigns.push(await Campaign.create({ ...rest, firm: H, startDate: new Date(Date.now() + startOffset * day), endDate: new Date(Date.now() + (startOffset + 21) * day), owner: U.marketing._id, createdBy: U.marketing._id }));
  }

  const leads = [];
  for (const [i, l] of D.makeLeads().entries()) {
    const { owner, daysAgo, ...rest } = l;
    const campaign = rest.source === 'email_campaign' ? campaigns[0]._id : rest.source === 'expo' ? campaigns[1]._id : rest.source === 'linkedin' ? campaigns[2]._id : undefined;
    const lead = await Lead.create({ ...rest, firm: H, campaign, persona: harmonicaPersona(rest.industry), owner: U[owner]._id, createdBy: U.marketing._id, nextFollowUpAt: ['new', 'contacted', 'qualified'].includes(rest.status) ? new Date(Date.now() + ((i % 5) - 1) * day) : undefined });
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
      firm: H,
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
        firm: H,
        account: deal.account, deal: deal._id, product: item.product, planName: item.name, devices: item.quantity,
        mrr: Math.round((item.quantity * item.unitPrice * (1 - item.discountPct / 100)) / months),
        billingCycle: item.billingCycle, startDate: start, renewalDate: renewal, owner: deal.owner, createdBy: U.admin._id,
      });
    }
  }
  await Subscription.create({ firm: H, account: A['Periyar Institute of Technology']._id, planName: 'Harmonica Cloud: Standard (legacy hostel meters)', devices: 8, mrr: 2400, billingCycle: 'yearly', startDate: ago(340), renewalDate: new Date(Date.now() + 25 * day), owner: U.support._id, createdBy: U.admin._id });
  await Subscription.create({ firm: H, account: A['Lakeview Mall']._id, planName: 'Continuous energy audit (per site)', devices: 1, mrr: 15000, billingCycle: 'monthly', startDate: ago(100), renewalDate: ago(5), status: 'past_due', owner: U.support._id, createdBy: U.admin._id });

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
  for (const a of acts) await Activity.create({ firm: H, ...a, createdBy: a.owner });

  // Automations
  const autos = await Automation.insertMany(D.automations.map((a, i) => ({ ...a, firm: H, createdBy: U.marketing._id, stats: { triggered: [9, 24, 7, 3, 2][i] ?? 0, sent: [17, 61, 10, 5, 2][i] ?? 0, failed: [0, 2, 1, 0, 0][i] ?? 0 } })));

  // A sample of past follow-up messages
  const msgs = leads.slice(0, 10).map((l, i) => ({
    firm: H,
    channel: i % 3 === 0 ? 'whatsapp' : 'email', to: i % 3 === 0 ? l.phone : l.email,
    subject: i % 3 === 0 ? undefined : `Thanks for your interest in Harmonica, ${l.firstName}`,
    body: `Hi ${l.firstName}, thanks for reaching out about energy monitoring at ${l.company}.`,
    status: i === 7 ? 'failed' : 'sent', error: i === 7 ? 'Mailbox unavailable' : undefined, simulated: true, provider: 'simulated',
    scheduledAt: ago(i + 1), sentAt: ago(i + 1), automation: autos[0]._id, lead: l._id,
  }));
  msgs.push({ firm: H, channel: 'email', to: leads[3].email, subject: 'A 30-day Harmonica pilot', body: 'Following up on the pilot…', status: 'queued', scheduledAt: new Date(Date.now() + 2 * day), automation: autos[1]._id, lead: leads[3]._id });
  await Message.insertMany(msgs);

  await seedOtherCompanies({ CO, U, A, C });
  await addStarterScripts({ Company, Product, CallScript });
  for (const a of Object.values(A)) await refreshAccountStats(a._id);

  const counts = {
    companies: Object.keys(CO).length,
    users: await User.countDocuments(), products: products.length, accounts: Object.keys(A).length,
    contacts: await Contact.countDocuments(), leads: leads.length, deals: deals.length,
    subscriptions: await Subscription.countDocuments(), activities: acts.length, campaigns: campaigns.length, automations: autos.length,
  };
  return { counts, logins: D.users.map((u) => `  ${u.role.padEnd(10)} ${u.email}`) };
}

/** Harmonica persona from the lead's industry (demo only). */
function harmonicaPersona(industry) {
  return {
    Manufacturing: 'plant_head', 'Cold storage': 'cold_chain_owner', 'Utilities & transformers': 'utility_engineer', 'Water & pumping': 'utility_engineer',
    'Energy auditors & ESCOs': 'energy_auditor',
  }[industry] || 'facility_manager';
}

/** A few leads and deals for the other companies, so the switcher has something to show. */
async function seedOtherCompanies({ CO, U, A, C }) {
  const sku = async (company, code) => Product.findOne({ firm: company._id, sku: code });
  const item = async (company, code, quantity = 1) => {
    const p = await sku(company, code);
    return { product: p._id, name: p.name, type: p.type, quantity, unitPrice: p.price, billingCycle: p.billingCycle };
  };
  // [name, account, stage, items, useCases, persona, details, delivery stage if won]
  const plan = [
    ['kabani', 'bdm', [
      ['Sahya Hospital: patient-monitor redesign', 'Sahya Multispeciality Hospital', 'proposal', [['KT-SVC-PCB', 1], ['KT-SVC-PROTO', 1]], ['Electronics & PCB design', 'Prototyping'], 'medtech_innovator', { phase: 'Prototype', engagement: 'Milestone-based', milestones: 3, advancePct: 30 }],
      ['Coastal Seafoods: cold-chain logger', 'Coastal Seafoods Exports', 'feasibility', [['KT-SVC-EMBED', 1], ['KT-SVC-PROTO', 1]], ['Embedded firmware', 'Prototyping'], 'msme_owner', { phase: 'Feasibility study', engagement: 'Fixed-price phase' }],
      ['Sri Kaveri: test-rig controller pilot batch', 'Sri Kaveri Auto Components', 'negotiation', [['KT-SVC-PILOT', 1], ['KT-SVC-DFM', 1]], ['Pilot batch', 'Production-ready design (DFM)'], 'corporate_rnd', { phase: 'Pilot batch', engagement: 'Milestone-based', milestones: 4, advancePct: 40 }],
      ['Malabar Cold Chain: smart door sensor', 'Malabar Cold Chain Pvt Ltd', 'won', [['KT-SVC-DESIGN', 1]], ['Product design', 'Electronics & PCB design'], 'msme_owner', { phase: 'Prototype', engagement: 'Milestone-based', milestones: 3, nextPhaseValue: 450000 }, 'validation'],
    ]],
    ['oneiq', 'sales3', [
      ['Nila Mills: attendance & weekly payroll', 'Nila Spinning Mills', 'demo', [['OQ-MSME-Y1', 1], ['OQ-AT100', 3], ['OQ-ONBOARD', 1]], ['Attendance', 'Weekly-wage payroll', 'Fingerprint + RFID device'], 'msme_owner', { track: 'HR & payroll (MSME)', employees: 620, device: 'Fingerprint + RFID (combined)', deviceCount: 3 }],
      ['Tech Meadows: HR + projects', 'Tech Meadows IT Park', 'quote', [['OQ-CUSTOM', 1], ['OQ-ONBOARD', 1]], ['Projects & Kanban', 'Automated stand-ups', 'Attendance'], 'startup_founder', { track: 'HR + projects (startups & teams)', employees: 45, device: 'RFID card', deviceCount: 1 }],
    ]],
    ['eventribe', 'bdm2', [
      ['Periyar Institute: Robotics workshop', 'Periyar Institute of Technology', 'won', [['ET-SETUP', 1]], ['Event page', 'Paid tickets', 'Check-in at the door'], 'college_organiser', { eventDate: new Date(Date.now() - 20 * day), city: 'Aluva', capacity: 120, ticketPrice: 499, ticketsSold: 112, checkedIn: 104 }, 'report'],
      ['Silver Sands: wellness retreat', 'Silver Sands Resort', 'selling', [['ET-PAID', 1], ['ET-SETUP', 1]], ['Event page', 'Paid tickets', 'Listed for discovery'], 'business_organiser', { eventDate: new Date(Date.now() + 18 * day), city: 'Kovalam', capacity: 40, ticketPrice: 6500, ticketsSold: 22, listedForDiscovery: true }],
    ]],
  ];
  for (const [key, owner, deals] of plan) {
    const company = CO[key];
    for (const [name, acc, stage, items, useCases, persona, details, delivery] of deals) {
      await new Deal({ firm: company._id, name, account: A[acc]._id, stage, persona, details, owner: U[owner]._id, createdBy: U[owner]._id, useCases,
        wonAt: stage === 'won' ? ago(45) : undefined,
        delivery: delivery ? { stage: delivery, history: [{ stage: delivery, at: ago(5), by: U[owner]._id }] } : undefined,
        items: await Promise.all(items.map(([code, q]) => item(company, code, q))), expectedCloseDate: new Date(Date.now() + 30 * day),
        stageHistory: [{ stage, at: new Date(), by: U[owner]._id }] }).save();
    }
  }
  // [company, owner, first name, title, their company, industry, interested in, source, persona, details]
  const leads = [
    ['kabani', 'bdm', 'Ramesh', 'Founder', 'Voltwise Mobility', 'EV & energy', ['Product design', 'Electronics & PCB design'], 'incubator', 'startup_founder',
      { clientType: 'Startup', ideaStage: 'Proof of concept', budgetRange: '₹10–25 lakh', fundingStatus: 'Grant / incubator funding', ndaRequired: true, ipOwnership: 'Client owns all IP' }],
    ['kabani', 'bdm', 'Ann', 'Doctor & founder', 'MediSense Devices', 'MedTech & healthcare devices', ['Product design', 'Certification support'], 'referral', 'medtech_innovator',
      { clientType: 'Startup', ideaStage: 'Sketches / concept', budgetRange: '₹25 lakh – 1 crore', fundingStatus: 'Angel / VC funded', regulatory: 'Medical device', ndaRequired: true }],
    ['kabani', 'bdm', 'Joel', 'Inventor', 'Joel (individual)', 'Robotics & automation', ['Prototyping', 'Embedded firmware'], 'startup_event', 'individual_innovator',
      { clientType: 'Individual innovator', ideaStage: 'Just an idea', budgetRange: 'Under ₹2 lakh', fundingStatus: 'Self-funded' }],
    ['oneiq', 'sales3', 'Suresh', 'Owner', 'Kochi Sheet Metal Works', 'Sheet metal & machining', ['Attendance', 'Daily-wage payroll', 'Fingerprint device'], 'field_visit', 'msme_owner',
      { track: 'HR & payroll (MSME)', employees: 48, wageCycle: ['Daily', 'Monthly'], shifts: 2, locations: 1, currentMethod: 'Paper register', device: 'Fingerprint', deviceCount: 1 }],
    ['oneiq', 'sales3', 'Priya', 'Co-founder', 'Brightlabs Studio', 'Startups & tech teams', ['Projects & Kanban', 'Automated stand-ups', 'Monthly payroll'], 'incubator', 'startup_founder',
      { track: 'HR + projects (startups & teams)', employees: 14, wageCycle: ['Monthly'], currentMethod: 'Excel', device: 'No device (mobile / manual)', projectTeams: 3 }],
    ['eventribe', 'bdm2', 'Nikhil', 'Community lead', 'Kochi Makers Meetup', 'Tech & startup meetups', ['Event page', 'Registrations', 'Free event', 'Listed for discovery'], 'self_signup', 'community_organiser',
      { organiserType: 'Community / club', teamSize: 'Just me', eventsPerYear: 12, expectedAttendees: 60, paidOrFree: 'Free', currentTool: 'Google Forms', wantsDiscovery: true }],
    ['eventribe', 'bdm2', 'Asha', 'Yoga teacher', 'Prana Yoga Studio', 'Fitness & wellness', ['Paid tickets', 'QR tickets', 'Check-in at the door'], 'instagram', 'independent_organiser',
      { organiserType: 'Individual', teamSize: 'Just me', eventsPerYear: 24, expectedAttendees: 20, paidOrFree: 'Paid', ticketPrice: 800, currentTool: 'WhatsApp & UPI' }],
    ['eventribe', 'bdm2', 'Fathima', 'Fest coordinator', 'Model Engineering College', 'College fests & clubs', ['Registrations', 'Online payments', 'Check-in at the door'], 'college', 'college_organiser',
      { organiserType: 'College / student body', teamSize: 'More than 5', eventsPerYear: 4, expectedAttendees: 800, paidOrFree: 'Both', ticketPrice: 200, currentTool: 'Google Forms' }],
  ];
  for (const [key, owner, firstName, title, company, industry, useCases, source, persona, details] of leads) {
    await Lead.create({ firm: CO[key]._id, owner: U[owner]._id, firstName, lastName: 'Demo', title, company, industry, useCases, source, persona, details, status: 'new', score: 40,
      email: `${firstName.toLowerCase()}@example.com`, consent: { email: true }, nextFollowUpAt: new Date(Date.now() + day) });
  }

  // A returning customer: a Harmonica customer's contact now asks OneIQ about attendance.
  const known = C['Malabar Cold Chain Pvt Ltd'];
  const match = await matchExistingCustomer({ email: known.email });
  const lead = await Lead.create({ firm: CO.oneiq._id, owner: match.account.owner, firstName: known.firstName, lastName: known.lastName, title: known.title,
    company: 'Malabar Cold Chain Pvt Ltd', email: known.email, phone: known.phone, industry: 'Manufacturing & fabrication', useCases: ['Attendance', 'Monthly payroll', 'Fingerprint device'],
    details: { track: 'HR & payroll (MSME)', employees: 140, wageCycle: ['Monthly'], shifts: 3, locations: 1, currentMethod: 'Excel', device: 'Fingerprint', deviceCount: 2 },
    source: 'website', status: 'new', score: 70, persona: 'msme_owner', returning: true, existingAccount: match.account._id, matchReason: match.reason,
    notes: 'Asked about shift attendance for 140 staff at the Feroke warehouse.' });
  await Activity.create({ firm: CO.oneiq._id, type: 'call', priority: 'high', subject: `Returning customer: call ${known.firstName} within 2 hours`,
    dueAt: new Date(Date.now() + 2 * 3600_000), lead: lead._id, account: match.account._id, owner: match.account.owner, system: true });
}
