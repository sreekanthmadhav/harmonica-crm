import { Company, Product, Account, Contact, Lead, Deal, Activity } from '../models/index.js';
import { profileKeyFor } from '../seed/profiles.js';
import { refreshAccountStats } from './customers.js';

/**
 * Ten sample customers across the four companies, each at a different point of the journey,
 * so a new team member can see how a lead becomes a deal and what happens after the sale.
 * Every record is tagged "sample" and can be removed in one go.
 */
const day = 86_400_000;
const at = (days) => new Date(Date.now() + days * day);
export const SAMPLE_TAG = 'sample';
const NOTE = 'Sample customer for learning the CRM. Remove all sample data from Companies > Sample data.';

// [company key, customer, contact, persona, lead, deal (optional), next activity]
export const SAMPLE_CUSTOMERS = [
  {
    company: 'kabani',
    account: { name: 'Thermasense Labs', industry: 'IoT & smart devices', city: 'Kozhikode' },
    contact: { firstName: 'Arjun', lastName: 'Menon', title: 'Founder', decisionRole: 'economic_buyer' },
    persona: 'startup_founder',
    lead: { status: 'new', source: 'incubator', score: 45, useCases: ['Product design', 'Prototyping'],
      details: { clientType: 'Startup', ideaStage: 'Sketches / concept', budgetRange: '₹10–25 lakh', fundingStatus: 'Grant / incubator funding', targetVolume: 2000, ndaRequired: true, ipOwnership: 'Client owns all IP' },
      notes: 'Wants a battery-powered temperature logger for vaccine carriers. Has a grant and a demo day in 4 months.' },
    activity: { type: 'call', subject: 'First call: idea, stage and funding (use the "Idea owner" script)', due: 0 },
  },
  {
    company: 'kabani',
    account: { name: 'CareWave MedTech', industry: 'MedTech & healthcare devices', city: 'Kochi' },
    contact: { firstName: 'Lakshmi', lastName: 'Nair', title: 'Cardiologist & co-founder', decisionRole: 'economic_buyer' },
    persona: 'medtech_innovator',
    lead: { status: 'qualified', source: 'referral', score: 70, useCases: ['Product design', 'Certification support'],
      details: { clientType: 'Startup', ideaStage: 'Proof of concept', budgetRange: '₹25 lakh – 1 crore', fundingStatus: 'Angel / VC funded', regulatory: 'Medical device', ndaRequired: true } },
    deal: { name: 'CareWave: wearable ECG patch, feasibility', stage: 'feasibility', items: [['KT-SVC-IDEA', 1], ['KT-SVC-MEDTECH', 1]],
      details: { phase: 'Feasibility study', engagement: 'Fixed-price phase', ipOwnership: 'Client owns all IP', nextPhaseValue: 1800000 }, close: 21 },
    activity: { type: 'meeting', subject: 'Feasibility review with the clinical team', due: 3 },
  },
  {
    company: 'kabani',
    account: { name: 'Kerala Agro Machines', industry: 'Robotics & automation', city: 'Thrissur' },
    contact: { firstName: 'Biju', lastName: 'Varghese', title: 'Managing director', decisionRole: 'economic_buyer' },
    persona: 'msme_owner',
    lead: { status: 'converted', source: 'industry_association', score: 85, useCases: ['Robotics & automation', 'Prototyping'],
      details: { clientType: 'MSME', ideaStage: 'Working prototype', budgetRange: '₹25 lakh – 1 crore', fundingStatus: 'Company budget approved', targetVolume: 300 } },
    deal: { name: 'Kerala Agro: coconut-tree climbing robot, prototype', stage: 'won', items: [['KT-SVC-ROBOTICS', 1], ['KT-SVC-PROTO', 1]],
      details: { phase: 'Prototype', engagement: 'Milestone-based', milestones: 4, advancePct: 30, ipOwnership: 'Client owns all IP', nextPhaseValue: 900000 }, wonDaysAgo: 40, delivery: 'prototype' },
    activity: { type: 'meeting', subject: 'Prototype demo at the Thrissur workshop', due: 6 },
  },
  {
    company: 'harmonica',
    account: { name: 'Sree Durga Rice Mill', industry: 'Food processing', city: 'Palakkad' },
    contact: { firstName: 'Murali', lastName: 'Krishnan', title: 'Owner', decisionRole: 'economic_buyer' },
    persona: 'plant_head',
    lead: { status: 'contacted', source: 'field_visit', score: 55, useCases: ['Energy monitoring', 'Machine health'], connectedLoadKw: 180,
      details: { monthlyBill: 210000, contractDemandKva: 200, criticalMachines: 'Paddy dryer blower, husker motors', connectivity: 'Mobile (4G)' },
      notes: 'Pays maximum-demand penalties most months.' },
    activity: { type: 'site_visit', subject: 'Site survey: main panel and dryer blower', due: 2 },
  },
  {
    company: 'harmonica',
    account: { name: 'Malabar Polymers', industry: 'Manufacturing', city: 'Kannur' },
    contact: { firstName: 'Rasheed', lastName: 'Ali', title: 'Plant head', decisionRole: 'technical_buyer' },
    persona: 'plant_head',
    lead: { status: 'converted', source: 'expo', score: 75, useCases: ['Energy monitoring', 'Predictive maintenance'], connectedLoadKw: 450,
      details: { monthlyBill: 620000, contractDemandKva: 500, criticalMachines: 'Injection moulding machines, chiller', connectivity: 'Wi-Fi' } },
    deal: { name: 'Malabar Polymers: 30-day pilot on moulding line', stage: 'pilot', items: [['HM-PANEL-KIT', 1], ['HM-VN-V1', 2], ['HM-SVC-PILOT', 1]],
      details: { pilotScope: '1 panel + 2 moulding machines', successCriteria: 'Find 8% saving and flag one motor fault early' }, close: 30 },
    activity: { type: 'call', subject: 'Pilot week-2 check-in: share the energy report', due: 1 },
  },
  {
    company: 'oneiq',
    account: { name: 'Precision Laser Works', industry: 'Sheet metal & machining', city: 'Coimbatore' },
    contact: { firstName: 'Senthil', lastName: 'Kumar', title: 'Owner', decisionRole: 'economic_buyer' },
    persona: 'msme_owner',
    lead: { status: 'converted', source: 'field_visit', score: 80, useCases: ['Attendance', 'Weekly-wage payroll', 'Fingerprint device'],
      details: { track: 'HR & payroll (MSME)', employees: 64, wageCycle: ['Weekly', 'Monthly'], shifts: 2, locations: 1, currentMethod: 'Paper register', device: 'Fingerprint', deviceCount: 2 } },
    deal: { name: 'Precision Laser: attendance & weekly payroll', stage: 'pilot', items: [['OQ-MSME-Y1', 1], ['OQ-DEV-FP', 2], ['OQ-ONBOARD', 1]],
      details: { track: 'HR & payroll (MSME)', employees: 64, device: 'Fingerprint', deviceCount: 2 }, close: 14 },
    activity: { type: 'demo', subject: 'Run the first weekly payroll with the pilot data', due: 4 },
  },
  {
    company: 'oneiq',
    account: { name: 'Nexgen Drones', industry: 'Startups & tech teams', city: 'Palakkad' },
    contact: { firstName: 'Meera', lastName: 'Pillai', title: 'CEO', decisionRole: 'economic_buyer' },
    persona: 'startup_founder',
    lead: { status: 'converted', source: 'incubator', score: 80, useCases: ['Projects & Kanban', 'Automated stand-ups', 'Monthly payroll'],
      details: { track: 'HR + projects (startups & teams)', employees: 22, wageCycle: ['Monthly'], currentMethod: 'Excel', device: 'RFID card', deviceCount: 1, projectTeams: 3 } },
    deal: { name: 'Nexgen Drones: HR + projects', stage: 'won', items: [['OQ-STARTUP', 1], ['OQ-DEV-RFID', 1], ['OQ-RFID-CARD', 22]],
      details: { track: 'HR + projects (startups & teams)', employees: 22, device: 'RFID card', deviceCount: 1, goLiveDate: at(-10), renewalDate: at(355) }, wonDaysAgo: 20, delivery: 'first_payroll' },
    activity: { type: 'call', subject: 'Turn on automated stand-ups for the 3 project teams', due: 2 },
  },
  {
    company: 'oneiq',
    account: { name: 'Model Engineering Incubator', industry: 'Education & incubators', city: 'Kochi' },
    contact: { firstName: 'Thomas', lastName: 'Joseph', title: 'Incubator manager', decisionRole: 'influencer' },
    persona: 'incubator_admin',
    lead: { status: 'new', source: 'website', score: 40, useCases: ['Projects & Kanban', 'Attendance'],
      details: { track: 'HR + projects (startups & teams)', employees: 90, wageCycle: ['Monthly'], currentMethod: 'Nothing formal', device: 'No device (mobile / manual)', projectTeams: 12 },
      notes: 'Wants one view of the 12 startups in their programme, like IIT Palakkad iHub.' },
    activity: { type: 'call', subject: 'First call: how they track their startups today', due: 0 },
  },
  {
    company: 'eventribe',
    account: { name: 'Kochi Runners Club', industry: 'Sports & fitness', city: 'Kochi' },
    contact: { firstName: 'Anjali', lastName: 'Das', title: 'Club secretary', decisionRole: 'economic_buyer' },
    persona: 'community_organiser',
    lead: { status: 'converted', source: 'instagram', score: 75, useCases: ['Event page', 'Paid tickets', 'Check-in at the door'],
      details: { organiserType: 'Community / club', teamSize: '2–5 people', eventsPerYear: 6, expectedAttendees: 400, paidOrFree: 'Paid', ticketPrice: 599, currentTool: 'Google Forms', wantsDiscovery: true } },
    deal: { name: 'Kochi Runners: Marine Drive 10K', stage: 'selling', items: [['ET-PAID', 1]],
      details: { eventDate: at(16), city: 'Marine Drive, Kochi', capacity: 400, ticketPrice: 599, ticketsSold: 238, listedForDiscovery: true }, close: 16 },
    activity: { type: 'whatsapp', subject: 'Send the 2-week reminder to registered runners', due: 2 },
  },
  {
    company: 'eventribe',
    account: { name: 'Ananya Yoga Studio', industry: 'Fitness & wellness', city: 'Thiruvananthapuram' },
    contact: { firstName: 'Ananya', lastName: 'Raj', title: 'Founder & teacher', decisionRole: 'economic_buyer' },
    persona: 'business_organiser',
    lead: { status: 'converted', source: 'self_signup', score: 80, useCases: ['Event page', 'Paid tickets', 'QR tickets'],
      details: { organiserType: 'Business / studio', teamSize: 'Just me', eventsPerYear: 12, expectedAttendees: 30, paidOrFree: 'Paid', ticketPrice: 1200, currentTool: 'WhatsApp & UPI' } },
    deal: { name: 'Ananya Yoga: sunrise beach retreat', stage: 'won', items: [['ET-PAID', 1]],
      details: { eventDate: at(-4), city: 'Kovalam', capacity: 30, ticketPrice: 1200, ticketsSold: 28, checkedIn: 26 }, wonDaysAgo: 4, delivery: 'payout' },
    activity: { type: 'call', subject: 'After-event call: payout, report and next retreat date', due: 1 },
  },
];

async function companiesByKey() {
  const out = {};
  for (const c of await Company.find().lean()) {
    const key = profileKeyFor(c) || c.key;
    if (key && !out[key]) out[key] = c;
  }
  return out;
}

/** A sales stage the company really has: the one asked for, or the second stage when its pipeline differs. */
function stageFor(company, wanted) {
  if (['won', 'lost'].includes(wanted)) return wanted;
  const stages = company.pipeline || [];
  return stages.find((s) => s.key === wanted)?.key || stages[Math.min(1, stages.length - 1)]?.key;
}

export async function sampleDataStatus() {
  return { loaded: await Lead.countDocuments({ tags: SAMPLE_TAG }), customers: SAMPLE_CUSTOMERS.length };
}

/** Loads the sample customers once. Runs again only after they were removed. */
export async function loadSampleData(user) {
  if (await Lead.countDocuments({ tags: SAMPLE_TAG })) return { skipped: true, ...(await sampleDataStatus()) };
  const CO = await companiesByKey();
  const tags = [SAMPLE_TAG];
  const owner = user._id;
  let n = 0;
  for (const s of SAMPLE_CUSTOMERS) {
    const company = CO[s.company];
    if (!company) continue;
    const slug = s.account.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const email = `${s.contact.firstName.toLowerCase()}@${slug}.example.com`;
    const phone = `+91 90000 ${String(10000 + n * 1111).slice(0, 5)}`;
    const lead = await Lead.create({
      firm: company._id, firstName: s.contact.firstName, lastName: s.contact.lastName, title: s.contact.title, company: s.account.name,
      email, phone, industry: s.account.industry, city: s.account.city, persona: s.persona, owner, createdBy: owner, tags,
      consent: { email: true, whatsapp: true }, nextFollowUpAt: s.lead.status === 'converted' ? undefined : at(s.activity.due),
      ...s.lead, notes: [s.lead.notes, NOTE].filter(Boolean).join('\n'),
    });
    let account;
    let contact;
    let deal;
    if (s.deal) {
      account = await Account.create({ name: s.account.name, industry: s.account.industry, type: s.deal.stage === 'won' ? 'customer' : 'prospect',
        address: { city: s.account.city, country: 'India' }, email, phone, owner, createdBy: owner, tags, notes: NOTE });
      contact = await Contact.create({ ...s.contact, account: account._id, email, phone, persona: s.persona, owner, createdBy: owner, tags });
      const products = await Product.find({ firm: company._id, sku: { $in: s.deal.items.map(([k]) => k) } }).lean();
      const items = s.deal.items.map(([sku, quantity]) => products.find((p) => p.sku === sku) && { p: products.find((p) => p.sku === sku), quantity })
        .filter(Boolean).map(({ p, quantity }) => ({ product: p._id, name: p.name, type: p.type, quantity, unitPrice: p.price, billingCycle: p.billingCycle }));
      const stage = stageFor(company, s.deal.stage);
      const won = stage === 'won';
      const delivery = won && s.deal.delivery && (company.delivery || []).some((d) => d.key === s.deal.delivery) ? s.deal.delivery : won ? company.delivery?.[0]?.key : undefined;
      deal = await new Deal({
        firm: company._id, name: s.deal.name, account: account._id, contact: contact._id, lead: lead._id, stage, persona: s.persona, details: s.deal.details,
        useCases: s.lead.useCases, items, owner, createdBy: owner, tags, source: s.lead.source,
        expectedCloseDate: won ? at(-(s.deal.wonDaysAgo || 0)) : at(s.deal.close || 30),
        wonAt: won ? at(-(s.deal.wonDaysAgo || 0)) : undefined,
        delivery: delivery ? { stage: delivery, history: [{ stage: delivery, at: at(-1), by: owner }] } : undefined,
        stageHistory: [{ stage, at: won ? at(-(s.deal.wonDaysAgo || 0)) : at(-3), by: owner }],
      }).save();
      await Lead.updateOne({ _id: lead._id }, { $set: { convertedAt: at(-7), convertedAccount: account._id, convertedContact: contact._id, convertedDeal: deal._id } });
    }
    await Activity.create({ firm: company._id, type: s.activity.type, subject: s.activity.subject, dueAt: at(s.activity.due), priority: s.activity.due === 0 ? 'high' : 'normal',
      lead: deal ? undefined : lead._id, deal: deal?._id, account: account?._id, contact: contact?._id, owner, createdBy: owner });
    if (account) await refreshAccountStats(account._id);
    n += 1;
  }
  return { loaded: n, customers: SAMPLE_CUSTOMERS.length };
}

/** Removes every record tagged "sample", and the activities attached to them. */
export async function removeSampleData() {
  const [leads, accounts, contacts, deals] = await Promise.all([Lead, Account, Contact, Deal].map((M) => M.find({ tags: SAMPLE_TAG }).distinct('_id')));
  const acts = await Activity.deleteMany({ $or: [{ lead: { $in: leads } }, { deal: { $in: deals } }, { account: { $in: accounts } }, { contact: { $in: contacts } }] });
  const res = {};
  for (const [name, M] of Object.entries({ leads: Lead, deals: Deal, contacts: Contact, accounts: Account })) res[name] = (await M.deleteMany({ tags: SAMPLE_TAG })).deletedCount;
  res.activities = acts.deletedCount;
  return res;
}
