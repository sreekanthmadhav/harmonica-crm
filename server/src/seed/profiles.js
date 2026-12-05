import { GROUP_PROFILES } from './profiles-group.js';

/**
 * Business and customer profiles of the group's companies (Dec 2026).
 * One source of truth: the CRM (Company.profile, Customer profiles page, persona playbooks)
 * and docs/business-profiles/*.md (node server/src/seed/profilesToMarkdown.js) both come from here.
 *
 * Facts come from each company's website (read 4 Dec 2026). Everything under
 * marketing / sales / product / kpis is a recommendation from a business
 * development point of view, not a statement of what the company does today.
 * The same content, in readable form, is in docs/business-profiles/.
 *
 * Persona `key`s are stored on leads and deals (field `persona`), so rename a
 * persona's `name` freely but keep its `key`.
 */

/** Rules every company follows so that no customer is missed and returning customers are treated better. */
export const CARE_RULES = [
  { key: 'owner', rule: 'Every new lead has an owner within 1 working hour.' },
  { key: 'first_response', rule: 'Every new lead is contacted within 24 hours.' },
  { key: 'next_step', rule: 'Every open lead and deal has a dated next step.' },
  { key: 'stale', rule: 'No open lead goes 14 days without contact: move it forward, nurture it, or close it with a reason.' },
  { key: 'returning', rule: 'A returning customer is recognised when the enquiry comes in, gets a call within 2 hours, and their account owner is told.' },
  { key: 'customer_touch', rule: 'Every customer hears from us at least every 60 days; key accounts get a review every quarter.' },
  { key: 'renewal', rule: 'Renewals are worked from 60 days before the date, never after it.' },
];

/** Customer tiers, worked out from won deals across all companies (see server/src/services/customers.js). */
export const TIERS = [
  { key: 'prospect', label: 'Prospect', rule: 'No won deal yet.' },
  { key: 'customer', label: 'New customer', rule: 'One won deal.' },
  { key: 'repeat', label: 'Repeat customer', rule: 'Two or more won deals with one company.' },
  { key: 'group', label: 'Group customer', rule: 'Has bought from two or more companies in the group.' },
  { key: 'key', label: 'Key account', rule: 'Three or more won deals, or ₹10 lakh or more won in total.' },
];

/** Shown next to the tier, whatever the tier is. */
export const DORMANT_RULE = 'Dormant: a customer with no recorded contact for 90 days.';

const BASE = {
  harmonica: {
    summary:
      'Harmonica (by Kabani Tech) is energy and asset intelligence for industry: a panel kit and sensors that measure energy, power quality, vibration, temperature and process values, and a cloud platform with live dashboards, WhatsApp/SMS/email alerts, reports, remote control and the HAI assistant.',
    businessModel: 'Hardware sold per site plus a yearly platform subscription; installation and support as services. Pilots on one site or the most important loads come first.',
    howTheyBuy: 'Contact form or phone, brochure download, then a site survey and a pilot. Stated process: Fit → Connect → See → Act.',
    segments: [
      { name: 'Manufacturing and process plants', description: 'Plants paying high electricity bills and demand penalties, with critical motors and pumps.' },
      { name: 'Cold storage and food processing', description: 'Sites where power cuts, generator use and temperature matter.' },
      { name: 'Campuses, hospitals and buildings', description: 'Facility teams responsible for many loads and energy compliance.' },
      { name: 'Utilities and transformers', description: 'Distribution utilities monitoring transformers and feeders.' },
      { name: 'Water and pumping', description: 'Pumping stations and water utilities.' },
      { name: 'Energy auditors, consultants and ESCOs', description: 'Partners who need measured baselines and before/after evidence.' },
    ],
    personas: [
      {
        key: 'plant_head', name: 'Plant head / maintenance manager', segment: 'Manufacturing and process plants', role: 'User and influencer; owner or CFO signs',
        goals: ['Lower energy bill and no demand penalties', 'Fewer unplanned breakdowns', 'Reports without spreadsheets'],
        pains: ['Finds problems only when the bill arrives or a machine fails', 'Manual meter readings'],
        triggers: ['High bill or demand penalty', 'A major breakdown', 'Tariff change or expansion'],
        channels: ['Plant visits', 'Industry associations and industrial parks', 'WhatsApp', 'Energy auditors'],
        objections: ['Payback period', 'Installation downtime', 'Data security'],
        offer: 'Site survey and a pilot on the most important loads, with a before/after report.',
        firstStep: 'Site survey visit.',
      },
      {
        key: 'facility_manager', name: 'Facility / engineering manager', segment: 'Campuses, hospitals and buildings', role: 'Manager of electrical and HVAC systems',
        goals: ['Visibility of every block and generator', 'Meet energy-code requirements for buildings', 'Fewer complaints'],
        pains: ['Many meters, no single view', 'Generator fuel and run hours hard to track'],
        triggers: ['Energy-code audit (ECSBC 2024 thresholds)', 'New building or block', 'Budget planning'],
        channels: ['Facility management networks', 'Consultants and auditors', 'LinkedIn'],
        objections: ['Fits with existing meters?', 'Procurement process'],
        offer: 'Building-wide monitoring starting with main incomers and generators.',
        firstStep: 'Walkthrough of the electrical room and single-line diagram.',
      },
      {
        key: 'energy_auditor', name: 'Energy auditor / ESCO (partner)', segment: 'Energy auditors, consultants and ESCOs', role: 'Partner who recommends and resells',
        goals: ['Measured baselines and audit-ready reports', 'Recurring work after the audit'],
        pains: ['Portable loggers give only a snapshot', 'Proving savings after measures'],
        triggers: ['New audit contract', 'Savings verification required'],
        channels: ['Professional associations', 'Direct partner outreach', 'Webinars'],
        objections: ['Margin and partner terms', 'Who owns the client relationship'],
        offer: 'Partner programme: monitoring for their clients, with reports under the audit.',
        firstStep: 'Partner call and a joint pilot at one of their clients.',
      },
      {
        key: 'utility_engineer', name: 'Utility / transformer engineer', segment: 'Utilities and transformers', role: 'Asset engineer; procurement by tender',
        goals: ['Fewer transformer failures', 'Load and power-quality data per transformer'],
        pains: ['Failures found late', 'Field visits for readings'],
        triggers: ['Failure analysis', 'Smart-grid or modernisation programme'],
        channels: ['Utility tenders', 'Pilot programmes', 'Research partnerships'],
        objections: ['Tender rules', 'Scale and support'],
        offer: 'Transformer monitoring pilot on a defined set of transformers.',
        firstStep: 'Technical presentation and pilot proposal.',
      },
      {
        key: 'cold_chain_owner', name: 'Cold storage / food processing owner', segment: 'Cold storage and food processing', role: 'Owner (decides and pays)',
        goals: ['Stock safe during power cuts', 'Lower generator and electricity cost'],
        pains: ['Temperature excursions found too late', 'Generator use not tracked'],
        triggers: ['A stock loss', 'Season start'],
        channels: ['WhatsApp', 'Trade associations', 'Referrals'],
        objections: ['Cost for a small site'],
        offer: 'Energy, generator and temperature alerts on WhatsApp.',
        firstStep: 'Site visit.',
      },
    ],
    journey: ['Discovery', 'Site survey', 'Pilot / PoC', 'Proposal', 'Negotiation', 'Won', 'Installation', 'Go-live and training', 'Monthly report review', 'Expansion to more loads or sites', 'Renewal'],
    returningCustomers: {
      definition: 'A live site that renews, adds loads or sensors, or adds another site.',
      treatment: ['Quarterly review of their savings report', 'Renewal worked 60 days ahead', 'Expansion quotes reuse the existing site data', 'Priority support line'],
    },
    crossSell: ['Industrial clients → OneIQ attendance (AT100) for the shop floor', 'Hardware customisation → Kabani Tech engineering'],
    marketing: [
      'One named case study with permission from a live site (transformer or campus deployment the website mentions).',
      'Content on demand penalties, ECSBC 2024 building thresholds and generator cost, aimed at plant and facility heads.',
      'A simple savings estimate page for leads to fill in (becomes a lead in the CRM).',
      'Keep the clear split between what is available today and what is coming next (predictive maintenance and anomaly detection are listed as coming next on the website).',
    ],
    sales: [
      'Lead with a site survey and a paid or time-boxed pilot; agree success measures before the pilot starts.',
      'Convert pilots with a before/after report and a proposal in the same meeting.',
      'Work through energy auditors and ESCOs as a channel; track them as partner accounts.',
    ],
    product: [
      'Publish a price guide (per site, per meter) so proposals are faster.',
      'Prioritise the roadmap items customers ask for in the CRM (record them as tags on deals).',
    ],
    kpis: ['Site surveys per month', 'Pilot to paid conversion', 'Sites live', 'Annual recurring revenue', 'Renewal rate', 'Devices under subscription'],
    websiteFixes: ['No pricing, no named clients and no case studies.', 'No social links on the Harmonica pages read.'],
  },

};

/**
 * Additions for the BDM: who to target first, why they buy, and what to ask on the first call.
 * Persona `audience`: buyer (pays us), partner (refers or resells), user (uses the product but does not pay us).
 */
const EXTRAS = {
  harmonica: {
    idealCustomer: 'A site with a high electricity bill and machines whose failure stops work: a plant, cold store, hospital, campus, transformer fleet or pumping station.',
    valueProps: [
      'Energy and cost per machine and shift, at your own tariff',
      'Warnings before contract demand is crossed',
      'Vibration and temperature alerts to plan maintenance before a breakdown',
      'Fits existing panels and meters; start with one panel or one critical machine',
      'Alerts on WhatsApp, so the right person sees them',
    ],
    salesMotion: 'Land and expand: a paid pilot on one panel or one critical machine with written success criteria, then the whole site, then sister sites.',
    salesCycle: '4 to 12 weeks for a pilot; 2 to 6 months for a multi-site rollout (assumption).',
    qualification: [
      'Monthly electricity bill and contract demand? Any demand penalties last year?',
      'Which machines stop production if they fail? When was the last breakdown?',
      'How many panels, meters and generator sets? Mobile signal or Wi-Fi at the panel?',
      'Who acts on an alert: maintenance, electrical, plant head?',
      'Who approves spend, and is there an energy or maintenance budget?',
      'Any audit, ESG or customer requirement for energy data?',
    ],
    note: 'The website talks of vibration and temperature alerts, not "predictive maintenance". Use that term in sales material only once trend-based failure prediction ships.',
  },
};

const PARTNERS = new Set(['energy_auditor']);

function build(key) {
  const { personas: extraPersonas = [], ...extra } = EXTRAS[key] || {};
  const base = BASE[key];
  return {
    ...base,
    ...extra,
    personas: [...base.personas, ...extraPersonas].map((p) => ({ audience: PARTNERS.has(p.key) ? 'partner' : 'buyer', ...p })),
  };
}

/** Bump when this file gains new sections or personas that existing databases should receive. */
export const PROFILE_VERSION = 3;
/** Profiles rewritten from scratch in a version: existing databases get the new profile in full, once. */
const REWRITTEN = { 3: ['kabani', 'oneiq', 'eventribe'] };

const withAudience = (p) => ({ ...p, personas: p.personas.map((x) => ({ audience: 'buyer', ...x })) });

export const PROFILES = {
  ...Object.fromEntries(Object.keys(GROUP_PROFILES).map((k) => [k, { ...withAudience(GROUP_PROFILES[k]), version: PROFILE_VERSION }])),
  harmonica: { ...build('harmonica'), version: PROFILE_VERSION },
};
// Keep the switcher's order in documents and seeds.
for (const k of ['kabani', 'harmonica', 'oneiq', 'eventribe']) { const v = PROFILES[k]; delete PROFILES[k]; PROFILES[k] = v; }

/** Match a company to its profile by name or domain. */
export function profileKeyFor(company = {}) {
  const n = String(company.name || '').toLowerCase().replace(/[^a-z]/g, '');
  const d = String(company.domain || '');
  if (n.includes('kabani') || d.includes('kabanitech')) return 'kabani';
  if (n.includes('harmonica') || d.includes('harmonica')) return 'harmonica';
  if (n.includes('oneiq') || d.includes('oneiq')) return 'oneiq';
  if (n.includes('eventribe') || d.includes('eventribe')) return 'eventribe';
  return null;
}

/**
 * Fill in profile sections a company does not have yet. Never overwrites what someone edited:
 * a section (e.g. personas, qualification) is added only when it is missing or empty.
 */
export function fillProfile(current = {}, key) {
  const source = PROFILES[key];
  if (!source) return null;
  const from = current?.version || 0;
  if (Object.entries(REWRITTEN).some(([v, keys]) => from < Number(v) && keys.includes(key))) return source;
  const out = { ...(current || {}) };
  let changed = false;
  for (const [k, v] of Object.entries(source)) {
    const cur = out[k];
    const empty = cur === undefined || cur === null || cur === '' || (Array.isArray(cur) && !cur.length);
    if (empty) {
      out[k] = v;
      changed = true;
    }
  }
  // Once per profile version: add personas that are new in this file, keep edited ones as they are.
  // (After that, a persona someone deletes in the app stays deleted.)
  if ((current?.version || 0) < PROFILE_VERSION) {
    const have = new Set((out.personas || []).map((p) => p.key));
    const missing = source.personas.filter((p) => !have.has(p.key));
    if (missing.length) out.personas = [...(out.personas || []), ...missing];
    out.version = PROFILE_VERSION;
    changed = true;
  }
  return changed ? out : null;
}
