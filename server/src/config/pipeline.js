/**
 * Sales vocabulary tuned for selling IoT hardware + monitoring subscriptions
 * to industrial and institutional customers. Edit here to change the pipeline.
 */
export const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'nurturing', 'unqualified', 'converted'];

// Every source any company uses; each company picks its own list (Company.leadSources, seed/setup.js).
export const LEAD_SOURCES = [
  'website', 'whatsapp', 'linkedin', 'facebook', 'instagram', 'referral',
  'expo', 'cold_call', 'email_campaign', 'partner', 'energy_auditor',
  'incubator', 'startup_event', 'college', 'industry_association', 'field_visit', 'existing_customer',
  'self_signup', 'attendee_to_organiser', 'community', 'venue_partner', 'other',
];

export const DEAL_STAGES = [
  { key: 'discovery', label: 'Discovery', probability: 10 },
  { key: 'site_survey', label: 'Site survey', probability: 25 },
  { key: 'pilot', label: 'Pilot / PoC', probability: 45 },
  { key: 'proposal', label: 'Proposal sent', probability: 60 },
  { key: 'negotiation', label: 'Negotiation', probability: 80 },
  { key: 'won', label: 'Won', probability: 100 },
  { key: 'lost', label: 'Lost', probability: 0 },
];
export const DEAL_STAGE_KEYS = DEAL_STAGES.map((s) => s.key);
export const OPEN_STAGES = DEAL_STAGE_KEYS.filter((k) => !['won', 'lost'].includes(k));

export const INDUSTRIES = [
  'Manufacturing', 'Cold storage', 'Hospitals & healthcare', 'Campus & institutions',
  'Utilities & transformers', 'Water & pumping', 'Commercial buildings', 'Retail & malls',
  'Hospitality', 'Energy auditors & ESCOs', 'Religious & community', 'Other',
];

export const USE_CASES = [
  'Energy monitoring', 'Demand control', 'DG monitoring', 'Transformer monitoring',
  'Power quality', 'Predictive maintenance', 'Sub-metering / tenant billing',
  'Continuous energy audit', 'Water & pump monitoring',
];

export const PRODUCT_TYPES = ['device', 'software', 'subscription', 'service'];
export const BILLING_CYCLES = ['one_time', 'monthly', 'quarterly', 'yearly'];

export const ACTIVITY_TYPES = ['call', 'meeting', 'site_visit', 'email', 'whatsapp', 'task', 'note', 'demo'];

export const CHANNELS = ['email', 'whatsapp', 'sms', 'linkedin', 'facebook', 'instagram'];
