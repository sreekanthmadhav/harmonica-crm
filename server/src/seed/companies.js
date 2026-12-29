import { STARTER_SCRIPTS } from './scripts.js';
import { PROFILES, fillProfile, profileKeyFor } from './profiles.js';
import { SETUP, SETUP_VERSION, PERSONA_MAP } from './setup.js';

/** The company's sales set-up (seed/setup.js) as Company fields. */
export function setupFields(key) {
  const s = SETUP[key];
  if (!s) return {};
  const out = { key, terms: s.terms, leadSources: s.leadSources, industries: s.industries, fields: s.fields, delivery: s.delivery, setupVersion: SETUP_VERSION };
  if (s.pipeline) out.pipeline = s.pipeline;
  if (s.useCases) out.useCases = s.useCases;
  return out;
}
/**
 * The group's companies and their catalogues, taken from their websites (Dec 2026).
 * `price: 0` means the website lists no price ("price on request"): fill it in from the Products page.
 * `demoPrice` is used only by the demo seed so the demo pipeline has values.
 */
export const COMPANIES = [
  {
    key: 'kabani',
    name: 'Kabani Tech',
    shortName: 'Kabani',
    domain: 'kabanitech.com',
    website: 'https://www.kabanitech.com',
    tagline: 'Build, Scale, and Ship Technology Faster',
    description: 'Product design and engineering: IoT, embedded systems, PCB design, MedTech and custom software, from concept to prototype, pilot builds and production-ready design.',
    brandColor: '#111111',
    sortOrder: 1,
    pipeline: [
      { key: 'enquiry', label: 'Enquiry', probability: 10 },
      { key: 'requirement_call', label: 'Requirement call', probability: 20 },
      { key: 'scoping', label: 'NDA & scoping', probability: 35 },
      { key: 'proposal', label: 'Proposal sent', probability: 55 },
      { key: 'negotiation', label: 'Negotiation', probability: 75 },
    ],
    useCases: ['Product design', 'Embedded systems & firmware', 'PCB design', 'Prototyping', 'Pilot builds', 'Production-ready design', 'Custom software', 'MedTech', 'IoT'],
    products: [
      { sku: 'KT-SVC-DESIGN', name: 'Product design & engineering', type: 'service', category: 'Engineering services', price: 0, demoPrice: 350000, description: 'End-to-end product design from concept to production-ready design.' },
      { sku: 'KT-SVC-EMBED', name: 'Embedded systems & firmware', type: 'service', category: 'Engineering services', price: 0, demoPrice: 250000, description: 'Embedded hardware and firmware development.' },
      { sku: 'KT-SVC-PCB', name: 'PCB design & layout', type: 'service', category: 'Engineering services', price: 0, demoPrice: 120000, description: 'Schematic, layout and fabrication-ready PCB design.' },
      { sku: 'KT-SVC-PROTO', name: 'Prototype build', type: 'service', category: 'Prototyping', price: 0, demoPrice: 180000, description: 'Working prototypes for validation and demos.' },
      { sku: 'KT-SVC-PILOT', name: 'Pilot build batch', type: 'service', category: 'Pilot manufacturing', price: 0, demoPrice: 450000, description: 'Small-batch pilot builds before production.' },
      { sku: 'KT-SVC-DFM', name: 'Production-ready design (DFM)', type: 'service', category: 'Engineering services', price: 0, demoPrice: 150000, description: 'Design for manufacturing and handover to production.' },
      { sku: 'KT-SVC-SW', name: 'Custom software development', type: 'service', category: 'Software', price: 0, demoPrice: 300000, description: 'Apps, dashboards and cloud software for hardware products.' },
      { sku: 'KT-SVC-MEDTECH', name: 'MedTech product development', type: 'service', category: 'Engineering services', price: 0, demoPrice: 600000, description: 'Medical device design and engineering.' },
      { sku: 'KT-SVC-IDEA', name: 'Idea review & feasibility study', type: 'service', category: 'Engineering services', price: 0, demoPrice: 50000, description: 'First paid step: what to build, how, what it costs and how long it takes.' },
      { sku: 'KT-SVC-ROBOTICS', name: 'Robotics & automation development', type: 'service', category: 'Engineering services', price: 0, demoPrice: 400000, description: 'Motor control, sensing and controller electronics for robots and machines.' },
      { sku: 'KT-NOKOO', name: 'Nokoo (AI agent operations)', type: 'software', category: 'Products', price: 0, demoPrice: 60000, billingCycle: 'yearly', description: 'AI agent operations platform.' },
    ],
  },
  {
    key: 'harmonica',
    name: 'Harmonica Energy',
    shortName: 'Harmonica',
    domain: 'harmonicaenergy.com',
    website: 'https://www.harmonicaenergy.com',
    tagline: 'Clarity for every Watt.',
    description: 'Energy, power-quality, vibration and process monitoring with alerts, remote control, reports and the HAI assistant.',
    brandColor: '#CC0000',
    sortOrder: 2,
    pipeline: [
      { key: 'discovery', label: 'Discovery', probability: 10 },
      { key: 'site_survey', label: 'Site survey', probability: 25 },
      { key: 'pilot', label: 'Pilot / PoC', probability: 45 },
      { key: 'proposal', label: 'Proposal sent', probability: 60 },
      { key: 'negotiation', label: 'Negotiation', probability: 80 },
    ],
    useCases: ['Energy monitoring', 'Demand control', 'DG monitoring', 'Transformer monitoring', 'Power quality', 'Predictive maintenance', 'Sub-metering / tenant billing', 'Continuous energy audit', 'Water & pump monitoring', 'Temperature monitoring', 'Vibration monitoring', 'Process sensors (pressure, flow, level)', 'VFD & motor health', 'Remote control'],
    products: [
      { sku: 'HM-PANEL-KIT', name: 'Harmonica panel kit (gateway + energy meter + PSU)', type: 'device', category: 'Hardware', price: 0, description: 'Fits existing panels: power supply, gateway with two antennas, DIN-rail energy meter.' },
      { sku: 'HM-MN-1P', name: 'MeterNode 1P (Wi-Fi energy meter)', type: 'device', category: 'Hardware', price: 0, description: 'Single-phase Wi-Fi energy meter for shops, tenants and sub-metering.' },
      { sku: 'HM-VN-V1', name: 'VibeNode V1 (vibration sensor)', type: 'device', category: 'Sensors', price: 0, description: 'Vibration and temperature node for motors, pumps and fans.' },
      { sku: 'HM-SENS-PROC', name: 'Process sensor (pressure / flow / level / temperature)', type: 'device', category: 'Sensors', price: 0, description: 'Add-on sensors where meters alone are not enough.' },
      { sku: 'HM-RELAY', name: 'Remote control module', type: 'device', category: 'Hardware', price: 0, description: 'Switch equipment on/off, schedules and automatic responses.' },
      { sku: 'HM-PLATFORM', name: 'Harmonica platform (per site)', type: 'subscription', category: 'Platform', price: 0, billingCycle: 'yearly', description: 'Dashboards, trends, WhatsApp/SMS/email alerts and reports.' },
      { sku: 'HM-HAI', name: 'HAI assistant', type: 'subscription', category: 'Platform', price: 0, billingCycle: 'yearly', description: 'Plain-language answers about site data, with source figures.' },
      { sku: 'HM-SVC-SETUP', name: 'Installation, setup & support', type: 'service', category: 'Services', price: 0, description: 'Hardware installation, connectivity, setup and ongoing support.' },
      { sku: 'HM-SVC-AUDIT', name: 'Energy audit services (ESCOs & auditors)', type: 'service', category: 'Services', price: 0, description: 'Baselines, before/after evidence and audit-ready reports.' },
    ],
  },
  {
    key: 'oneiq',
    name: 'OneIQ',
    shortName: 'OneIQ',
    domain: 'oneiq.xyz',
    website: 'https://www.oneiq.xyz',
    tagline: 'One less thing to chase.',
    description: 'HR platform: attendance, payroll, leave and project management, with the AT100 attendance terminal.',
    brandColor: '#2563eb',
    sortOrder: 3,
    pipeline: [
      { key: 'new', label: 'New enquiry', probability: 10 },
      { key: 'demo_booked', label: 'Demo booked', probability: 25 },
      { key: 'demo_done', label: 'Demo done', probability: 45 },
      { key: 'trial', label: 'Trial', probability: 60 },
      { key: 'proposal', label: 'Proposal / quote', probability: 75 },
    ],
    useCases: ['Attendance', 'Payroll', 'Leave', 'Overtime', 'Projects & tasks', 'Daily standups', 'Billing', 'Biometric / NFC terminal'],
    products: [
      { sku: 'OQ-MSME-Y1', name: 'OneIQ for MSMEs: year 1 (up to 15 employees)', type: 'subscription', category: 'Plans', price: 9500, billingCycle: 'yearly', description: 'Attendance, payroll, leave, overtime, optional billing.' },
      { sku: 'OQ-MSME-RENEW', name: 'OneIQ for MSMEs: renewal (from year 2)', type: 'subscription', category: 'Plans', price: 4000, billingCycle: 'yearly', description: 'Annual renewal for up to 15 employees.' },
      { sku: 'OQ-EXTRA-EMP', name: 'Additional employee', type: 'subscription', category: 'Add-ons', price: 0, billingCycle: 'yearly', unit: 'employee', description: 'Per employee above the plan limit. Price to confirm.' },
      { sku: 'OQ-STARTUP', name: 'OneIQ HR + projects (startups & teams)', type: 'subscription', category: 'Plans', price: 15000, billingCycle: 'yearly', description: 'HR and payroll plus projects, Kanban and automated stand-ups that fill the Kanban board. Billing period to confirm.' },
      { sku: 'OQ-CUSTOM', name: 'OneIQ, Your Way (custom plan)', type: 'subscription', category: 'Plans', price: 0, demoPrice: 40000, billingCycle: 'yearly', description: 'Flexible team size, custom features and integrations. By quote.' },
      { sku: 'OQ-AT100', name: 'ONEIQ AT100 combined device (fingerprint + RFID)', type: 'device', category: 'Hardware', price: 0, demoPrice: 12000, description: 'Fingerprint and card check-ins in one device.' },
      { sku: 'OQ-DEV-FP', name: 'Fingerprint attendance device', type: 'device', category: 'Hardware', price: 0, demoPrice: 8000, description: 'Fingerprint check-in for MSME shop floors.' },
      { sku: 'OQ-DEV-RFID', name: 'RFID card attendance device', type: 'device', category: 'Hardware', price: 0, demoPrice: 6000, description: 'Card check-in; cards issued per employee.' },
      { sku: 'OQ-RFID-CARD', name: 'RFID employee card', type: 'device', category: 'Hardware', price: 0, demoPrice: 60, unit: 'card', description: 'One card per employee.' },
      { sku: 'OQ-ONBOARD', name: 'Onboarding & setup', type: 'service', category: 'Services', price: 0, demoPrice: 5000, description: 'Data import, configuration and training.' },
    ],
  },
  {
    key: 'eventribe',
    name: 'Eventribe',
    shortName: 'Eventribe',
    domain: 'eventribe.in',
    website: 'https://eventribe.in',
    tagline: 'One link for your event, a QR ticket for every guest',
    description: 'Event pages, booking without accounts, QR tickets, guest lists and phone check-in for workshops, classes, meetups and retreats.',
    brandColor: '#7c3aed',
    sortOrder: 4,
    pipeline: [
      { key: 'lead', label: 'New host lead', probability: 10 },
      { key: 'onboarding', label: 'Onboarding call', probability: 30 },
      { key: 'first_event', label: 'First event live', probability: 60 },
      { key: 'repeat', label: 'Repeat host', probability: 85 },
    ],
    useCases: ['Workshops', 'Classes', 'Meetups', 'Trainings', 'Community nights', 'Retreats', 'Paid ticketing', 'Free events'],
    products: [
      { sku: 'ET-FREE', name: 'Free events', type: 'software', category: 'Platform', price: 0, description: 'No fees on free events, no setup fee.' },
      { sku: 'ET-PAID', name: 'Paid ticketing', type: 'software', category: 'Platform', price: 0, description: 'Ticket types, prices and capacity limits. Fee per pricing page.' },
      { sku: 'ET-SETUP', name: 'Event setup assistance', type: 'service', category: 'Services', price: 0, demoPrice: 3000, description: 'Help creating event pages, ticket types and scanner logins.' },
    ],
  },
];

/** Create the companies and their catalogues. Returns { [key]: companyDoc }. */
export async function createCompanies({ Company, Product }, { demoPrices = false, skipProductsFor = [] } = {}) {
  const out = {};
  for (const { key, products, ...data } of COMPANIES) {
    const company = await Company.create({ ...data, ...setupFields(key), profile: PROFILES[key] || {} });
    out[key] = company;
    if (skipProductsFor.includes(key)) continue;
    await Product.insertMany(
      products.map(({ demoPrice, ...p }) => ({
        ...p,
        price: demoPrices && demoPrice ? demoPrice : p.price,
        billingCycle: p.billingCycle || 'one_time',
        firm: company._id,
      })),
    );
  }
  return out;
}

const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const FILL = ['shortName', 'domain', 'website', 'tagline', 'description', 'brandColor', 'pipeline', 'useCases', 'sortOrder'];

/**
 * Start-up sync that never deletes anything: adds any group company that is missing (with its
 * product and service list), fills in fields an existing company does not have yet, and fills
 * profile sections that are missing (see fillProfile), and applies a new sales set-up once per
 * SETUP_VERSION. Companies match by name (ignoring spaces and case) or domain.
 */
export async function syncCompanies({ Company, Product, Deal, Lead }) {
  const existing = await Company.find().lean();
  const created = [];
  const updated = [];
  for (const { key, products, ...data } of COMPANIES) {
    const match = existing.find((c) => norm(c.name) === norm(data.name) || (c.domain && c.domain === data.domain));
    if (!match) {
      const company = await Company.create({ ...data, ...setupFields(key), profile: PROFILES[key] || {} });
      await Product.insertMany(products.map(({ demoPrice, ...p }) => ({ ...p, billingCycle: p.billingCycle || 'one_time', firm: company._id })));
      created.push(company.name);
      continue;
    }
    const set = {};
    for (const k of FILL) if (match[k] === undefined || match[k] === '' || (Array.isArray(match[k]) && !match[k].length)) set[k] = data[k];
    const profile = fillProfile(match.profile, profileKeyFor(match) || key);
    if (profile) set.profile = profile;
    // New sales set-up (pipeline, fields, after-sale track): applied once per SETUP_VERSION, moving deals and personas along.
    if ((match.setupVersion || 0) < SETUP_VERSION) {
      Object.assign(set, setupFields(key));
      const stageMap = SETUP[key]?.stageMap || {};
      if (Deal) for (const [from, to] of Object.entries(stageMap)) await Deal.updateMany({ firm: match._id, stage: from }, { $set: { stage: to } });
      const personaMap = PERSONA_MAP[key] || {};
      for (const Model of [Deal, Lead].filter(Boolean)) {
        for (const [from, to] of Object.entries(personaMap)) await Model.updateMany({ firm: match._id, persona: from }, { $set: { persona: to } });
      }
    }
    if (Object.keys(set).length) {
      await Company.updateOne({ _id: match._id }, { $set: set });
      updated.push(data.name);
    }
    const empty = !(await Product.countDocuments({ firm: match._id }));
    if (empty || (match.setupVersion || 0) < SETUP_VERSION) {
      // Add catalogue items that are new in this file (matched by code), once per set-up version, so a
      // product someone deleted stays deleted. Never removes or reprices existing ones.
      const have = new Set(await Product.find({ firm: match._id }).distinct('sku'));
      const missing = products.filter((p) => !have.has(p.sku));
      if (missing.length) await Product.insertMany(missing.map(({ demoPrice, ...p }) => ({ ...p, billingCycle: p.billingCycle || 'one_time', firm: match._id })));
    }
  }
  return { created, updated };
}

/**
 * Adds the starter call scripts (seed/scripts.js) to each group company once, as live version 1.0.
 * A company that already has scripts, or got the starters before, is left alone.
 */
export async function addStarterScripts({ Company, Product, CallScript }) {
  const added = [];
  for (const c of await Company.find({ starterScriptsAt: null }).lean()) {
    const key = profileKeyFor(c) || c.key;
    const list = STARTER_SCRIPTS[key];
    if (!list) continue;
    if (!(await CallScript.countDocuments({ firm: c._id }))) {
      const products = await Product.find({ firm: c._id }).select('sku').lean();
      const idOf = Object.fromEntries(products.map((p) => [p.sku, p._id]));
      for (const { products: skus, ...rest } of list) {
        const s = new CallScript({ ...rest, firm: c._id, products: skus.map((k) => idOf[k]).filter(Boolean), major: 1, minor: 0, status: 'live', publishedAt: new Date(), changeNote: 'Starter script' });
        await s.save();
      }
      added.push(c.name);
    }
    await Company.updateOne({ _id: c._id }, { $set: { starterScriptsAt: new Date() } });
  }
  return added;
}
