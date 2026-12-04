import { PROFILES } from './profiles.js';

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
    useCases: ['Energy monitoring', 'Demand control', 'DG monitoring', 'Transformer monitoring', 'Power quality', 'Predictive maintenance', 'Sub-metering / tenant billing', 'Continuous energy audit', 'Water & pump monitoring', 'Remote control'],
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
      { sku: 'OQ-STARTUP', name: 'OneIQ for Startups', type: 'subscription', category: 'Plans', price: 15000, billingCycle: 'yearly', description: 'MSME features plus projects, task allocation and daily standups. Billing period to confirm.' },
      { sku: 'OQ-CUSTOM', name: 'OneIQ, Your Way (custom plan)', type: 'subscription', category: 'Plans', price: 0, demoPrice: 40000, billingCycle: 'yearly', description: 'Flexible team size, custom features and integrations. By quote.' },
      { sku: 'OQ-AT100', name: 'ONEIQ AT100 attendance terminal', type: 'device', category: 'Hardware', price: 0, demoPrice: 12000, description: 'Fingerprint, NFC and manual check-ins.' },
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
    const company = await Company.create({ ...data, profile: PROFILES[key] || {} });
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
 * Start-up sync that never deletes anything: adds any group company that is
 * missing (with its product and service list), fills in fields an existing
 * company does not have yet, and adds the business profile if it has none.
 * Companies are matched by name (ignoring spaces and case) or domain.
 */
export async function syncCompanies({ Company, Product }) {
  const existing = await Company.find().lean();
  const created = [];
  const updated = [];
  for (const { key, products, ...data } of COMPANIES) {
    const match = existing.find((c) => norm(c.name) === norm(data.name) || (c.domain && c.domain === data.domain) || (c.domains || []).includes(data.domain));
    if (!match) {
      const company = await Company.create({ ...data, profile: PROFILES[key] || {} });
      await Product.insertMany(products.map(({ demoPrice, ...p }) => ({ ...p, billingCycle: p.billingCycle || 'one_time', firm: company._id })));
      created.push(company.name);
      continue;
    }
    const set = {};
    if (norm(match.name) === norm(data.name) && match.name !== data.name) set.name = data.name;
    for (const k of FILL) if (match[k] === undefined || match[k] === '' || (Array.isArray(match[k]) && !match[k].length)) set[k] = data[k];
    if (!match.profile || !Object.keys(match.profile).length) set.profile = PROFILES[key] || {};
    if (Object.keys(set).length) {
      await Company.updateOne({ _id: match._id }, { $set: set });
      updated.push(data.name);
    }
    if (!(await Product.countDocuments({ firm: match._id }))) {
      await Product.insertMany(products.map(({ demoPrice, ...p }) => ({ ...p, billingCycle: p.billingCycle || 'one_time', firm: match._id })));
    }
  }
  return { created, updated };
}
