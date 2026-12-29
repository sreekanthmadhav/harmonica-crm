/** Form definitions shared by list pages and detail pages. */
import { stagesFor } from '../context/CompanyContext.jsx';

// Shown only in "All companies" view when creating; otherwise the record goes to the selected company.
const firm = { name: 'firm', label: 'Company', type: 'ref', source: 'company', required: true, placeholder: 'Pick a company…', hidden: (v, { company }) => Boolean(v._id) || (!company.isAll && !v.firm) };
export const companyOf = (c, v) => (v?.firm ? c.byId(v.firm) : c.company);
const useCaseOptions = (m, c, v) => companyOf(c, v)?.useCases?.length ? companyOf(c, v).useCases : m?.useCases;
// Personas come from the company's customer profile (Companies page). Hidden when the company has none.
const personaOptions = (_m, c, v) => (companyOf(c, v)?.profile?.personas || []).filter((p) => p.audience !== 'user').map((p) => ({ value: p.key, label: p.name }));
const persona = { name: 'persona', label: 'Customer persona', type: 'select', options: personaOptions, half: true, hidden: (v, { company }) => !personaOptions(null, company, v).length };
// Each company's own lists (seed/setup.js on the server), falling back to the defaults.
const industryOptions = (m, c, v) => (companyOf(c, v)?.industries?.length ? companyOf(c, v).industries : m?.industries);
export const sourceOptions = (m, c, v) => {
  const keys = companyOf(c, v)?.leadSources?.length ? companyOf(c, v).leadSources : m?.leadSources || [];
  return keys.map((k) => ({ value: k, label: m?.sourceLabels?.[k] || k }));
};
// Harmonica's energy fields only show for Harmonica.
const onlyEnergy = (v, { company }) => companyOf(company, v)?.key !== 'harmonica';
// Placeholder for the company's own fields (Company.fields.lead / .deal), stored under `details`.
const custom = (kind, title) => ({ custom: kind, title });
const owner = { name: 'owner', label: 'Owner', type: 'ref', source: 'user', half: true, placeholder: 'Me', hidden: (_v, { can }) => !can('users', 'read') };

export const leadFields = [
  firm,
  { section: 'Person' },
  { name: 'firstName', label: 'First name', required: true, half: true },
  { name: 'lastName', label: 'Last name', half: true },
  { name: 'title', label: 'Job title', half: true, placeholder: 'Plant head, Facility manager…' },
  { name: 'email', label: 'Email', type: 'email', half: true },
  { name: 'phone', label: 'Phone', type: 'tel', half: true },
  { name: 'whatsapp', label: 'WhatsApp', type: 'tel', half: true },
  { section: 'Company & site' },
  { name: 'company', label: 'Company', half: true },
  { name: 'industry', label: 'Industry / domain', type: 'select', options: industryOptions, half: true },
  persona,
  { name: 'city', label: 'City', half: true },
  { name: 'state', label: 'State', half: true },
  { name: 'connectedLoadKw', label: 'Connected load (kW)', type: 'number', half: true, hidden: onlyEnergy },
  { name: 'estimatedDevices', label: 'Est. devices / points', type: 'number', half: true, hidden: onlyEnergy },
  { name: 'useCases', label: 'Interested in', type: 'multi', options: useCaseOptions },
  custom('lead', 'About this enquiry'),
  { section: 'Qualification' },
  { name: 'source', label: 'Source', type: 'select', options: sourceOptions, half: true, required: true },
  { name: 'status', label: 'Status', type: 'select', options: (m) => m?.leadStatuses?.filter((s) => s !== 'converted').map((s) => ({ value: s, label: m.leadStatusLabels?.[s] || s })), half: true, required: true, hint: 'New → Contacted → Qualified, or Not a fit. Start deal from the lead page.' },
  { name: 'score', label: 'Score (0–100)', type: 'number', min: 0, max: 100, half: true },
  { name: 'estimatedValue', label: 'Est. value (₹)', type: 'number', half: true },
  { name: 'nextFollowUpAt', label: 'Next follow-up', type: 'date', half: true, hint: 'Becomes a task in My day' },
  owner,
  { name: 'campaign', label: 'Campaign', type: 'ref', source: 'campaign', half: true },
  { name: 'tags', label: 'Tags', type: 'tags', half: true },
  { section: 'Consent for automated follow-ups' },
  { name: 'consent.email', type: 'checkbox', label: 'Email', checkboxLabel: 'OK to email', half: true },
  { name: 'consent.whatsapp', type: 'checkbox', label: 'WhatsApp', checkboxLabel: 'Opted in to WhatsApp', half: true },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

export const accountFields = [
  { name: 'name', label: 'Company name', required: true },
  { name: 'type', label: 'Type', type: 'select', options: ['prospect', 'customer', 'partner', 'channel', 'churned'], half: true, required: true },
  { name: 'industry', label: 'Industry', type: 'select', options: (m) => m?.industries, half: true },
  { name: 'website', label: 'Website', half: true },
  { name: 'phone', label: 'Phone', half: true },
  { name: 'email', label: 'Email', type: 'email', half: true },
  { name: 'gstin', label: 'GSTIN', half: true },
  { name: 'employees', label: 'Employees', type: 'number', half: true },
  { name: 'annualEnergySpend', label: 'Annual energy spend (₹)', type: 'number', half: true },
  { name: 'health', label: 'Health', type: 'select', options: ['good', 'watch', 'at_risk'], half: true },
  owner,
  { section: 'Address' },
  { name: 'address.line1', label: 'Address' },
  { name: 'address.city', label: 'City', half: true },
  { name: 'address.state', label: 'State', half: true },
  { name: 'address.pincode', label: 'PIN code', half: true },
  { name: 'address.country', label: 'Country', half: true },
  { name: 'tags', label: 'Tags', type: 'tags' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

export const contactFields = [
  { name: 'firstName', label: 'First name', required: true, half: true },
  { name: 'lastName', label: 'Last name', half: true },
  { name: 'account', label: 'Account', type: 'ref', source: 'account' },
  { name: 'title', label: 'Job title', half: true },
  { name: 'department', label: 'Department', half: true },
  { name: 'decisionRole', label: 'Buying role', type: 'select', options: ['economic_buyer', 'technical_buyer', 'user', 'influencer', 'champion', 'other'], half: true },
  { name: 'persona', label: 'Customer persona', type: 'select', half: true, options: (_m, c) => (c.isAll ? c.companies : [c.company]).flatMap((co) => (co?.profile?.personas || []).map((p) => ({ value: p.key, label: c.isAll ? `${co.shortName || co.name}: ${p.name}` : p.name }))) },
  owner,
  { name: 'email', label: 'Email', type: 'email', half: true },
  { name: 'phone', label: 'Phone', half: true },
  { name: 'whatsapp', label: 'WhatsApp', half: true },
  { name: 'linkedin', label: 'LinkedIn URL', half: true },
  { name: 'consent.email', type: 'checkbox', checkboxLabel: 'OK to email', half: true },
  { name: 'consent.whatsapp', type: 'checkbox', checkboxLabel: 'Opted in to WhatsApp', half: true },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

export const dealFields = [
  firm,
  { name: 'name', label: 'Name', required: true, placeholder: 'Customer: what they are buying' },
  { name: 'account', label: 'Account', type: 'ref', source: 'account', half: true },
  { name: 'contact', label: 'Main contact', type: 'ref', source: 'contact', half: true, filter: (v) => (v.account ? { account: v.account } : {}) },
  { name: 'stage', label: 'Stage', type: 'select', options: (m, c, v) => stagesFor(companyOf(c, v), m).filter((s) => !['won', 'lost'].includes(s.key)).map((s) => ({ value: s.key, label: s.label })), half: true, hidden: (v) => Boolean(v._id) },
  { name: 'expectedCloseDate', label: 'Expected close', type: 'date', half: true },
  { name: 'probability', label: 'Probability %', type: 'number', min: 0, max: 100, half: true },
  owner,
  { name: 'sites', label: 'Sites', type: 'number', half: true, hidden: onlyEnergy },
  { name: 'devices', label: 'Devices / points', type: 'number', half: true, hidden: onlyEnergy },
  { name: 'amountOverride', label: 'Value override (₹)', type: 'number', half: true, hint: 'Leave empty to use line items' },
  { name: 'source', label: 'Source', type: 'select', options: sourceOptions, half: true },
  persona,
  { name: 'useCases', label: 'Use cases', type: 'multi', options: useCaseOptions },
  custom('deal', 'Details'),
  { name: 'nextStep', label: 'Next step', half: true, placeholder: 'e.g. Site survey with the plant head' },
  { name: 'nextStepAt', label: 'Next step date', type: 'date', half: true, hint: 'Becomes a task in My day' },
  { name: 'competitorNotes', label: 'Competition notes (internal)', type: 'textarea', rows: 2 },
  { name: 'tags', label: 'Tags', type: 'tags' },
];

export const activityFields = [
  firm,
  { name: 'type', label: 'Type', type: 'select', options: (m) => m?.activityTypes, half: true, required: true },
  { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'normal', 'high'], half: true },
  { name: 'subject', label: 'Subject', required: true },
  { name: 'dueAt', label: 'Due', type: 'datetime', half: true },
  owner,
  { name: 'notes', label: 'Notes', type: 'textarea' },
  { name: 'done', type: 'checkbox', checkboxLabel: 'Completed', half: true },
  { name: 'outcome', label: 'Outcome', half: true, hidden: (v) => !v.done },
];

export const productFields = [
  firm,
  { name: 'sku', label: 'SKU', required: true, half: true },
  { name: 'type', label: 'Type', type: 'select', options: (m) => m?.productTypes, half: true, required: true },
  { name: 'name', label: 'Name', required: true },
  { name: 'category', label: 'Category', half: true },
  { name: 'unit', label: 'Unit', half: true, placeholder: 'unit, point, site…' },
  { name: 'price', label: 'Price (₹)', type: 'number', half: true, required: true, hint: '0 = price on request' },
  { name: 'billingCycle', label: 'Billing', type: 'select', options: (m) => m?.billingCycles, half: true, required: true },
  { name: 'taxPct', label: 'GST %', type: 'number', half: true },
  { name: 'active', type: 'checkbox', checkboxLabel: 'Active (available for quotes)', half: true },
  { name: 'description', label: 'Description', type: 'textarea' },
];

export const subscriptionFields = [
  firm,
  { name: 'account', label: 'Account', type: 'ref', source: 'account', required: true },
  { name: 'planName', label: 'Plan', required: true },
  { name: 'product', label: 'Product', type: 'ref', source: 'product', filter: () => ({ type: 'subscription' }), half: true },
  { name: 'status', label: 'Status', type: 'select', options: ['trial', 'active', 'past_due', 'cancelled'], half: true },
  { name: 'devices', label: 'Devices', type: 'number', half: true },
  { name: 'mrr', label: 'MRR (₹ / month)', type: 'number', half: true },
  { name: 'billingCycle', label: 'Billing', type: 'select', options: ['monthly', 'quarterly', 'yearly'], half: true },
  { name: 'autoRenew', type: 'checkbox', checkboxLabel: 'Auto-renew', half: true },
  { name: 'startDate', label: 'Start', type: 'date', half: true },
  { name: 'renewalDate', label: 'Renewal date', type: 'date', half: true },
  owner,
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

export const campaignFields = [
  firm,
  { name: 'name', label: 'Campaign name', required: true },
  { name: 'type', label: 'Type', type: 'select', options: ['email_blast', 'whatsapp_broadcast', 'social_post', 'event', 'webinar', 'expo', 'content', 'paid_ads'], half: true },
  { name: 'channel', label: 'Channel', type: 'select', options: ['email', 'whatsapp', 'sms', 'linkedin', 'facebook', 'instagram', 'offline', 'multi'], half: true },
  { name: 'status', label: 'Status', type: 'select', options: ['draft', 'scheduled', 'paused', 'completed'], half: true },
  { name: 'objective', label: 'Objective', half: true },
  { name: 'startDate', label: 'Start', type: 'date', half: true },
  { name: 'endDate', label: 'End', type: 'date', half: true },
  { name: 'budget', label: 'Budget (₹)', type: 'number', half: true },
  { name: 'spend', label: 'Spend to date (₹)', type: 'number', half: true },
  { section: 'Audience (leads)' },
  { name: 'audience.industries', label: 'Industries', type: 'multi', options: (m) => m?.industries },
  { name: 'audience.leadStatuses', label: 'Lead statuses', type: 'multi', options: (m) => m?.leadStatuses?.filter((s) => s !== 'converted').map((s) => ({ value: s, label: m.leadStatusLabels?.[s] || s })) },
  { name: 'audience.tags', label: 'Tags', type: 'tags' },
  { section: 'Content' },
  { name: 'content.subject', label: 'Subject (email)' },
  { name: 'content.body', label: 'Message', type: 'textarea', rows: 6, hint: 'Use {{contact.firstName}} and {{company}} to personalise' },
  { name: 'content.mediaUrl', label: 'Image / media URL' },
  { section: 'Results (update manually for offline / ads)' },
  { name: 'metrics.opened', label: 'Opened / impressions', type: 'number', half: true },
  { name: 'metrics.clicked', label: 'Clicked', type: 'number', half: true },
  { name: 'metrics.replied', label: 'Replied', type: 'number', half: true },
  { name: 'metrics.leads', label: 'Leads generated', type: 'number', half: true },
];

export const userFields = [
  { name: 'name', label: 'Full name', required: true },
  { name: 'email', label: 'Email (login)', type: 'email', required: true, half: true },
  { name: 'role', label: 'Role', type: 'select', options: (m) => Object.entries(m?.roles || {}).map(([k, r]) => ({ value: k, label: r.label })), half: true, required: true },
  { name: 'title', label: 'Job title', half: true },
  { name: 'phone', label: 'Phone', half: true },
  { name: 'territory', label: 'Territory', half: true },
  { name: 'manager', label: 'Reports to', type: 'ref', source: 'user', half: true },
  { name: 'companies', label: 'Companies this person works for (none selected = all)', type: 'multi', options: (m, c) => c.companies.map((x) => ({ value: x._id, label: x.name })), hidden: (v) => ['director', 'admin'].includes(v.role) },
  { name: 'targets.monthlyRevenue', label: 'Monthly revenue target (₹)', type: 'number', half: true },
  { name: 'targets.monthlyDeals', label: 'Monthly deals target', type: 'number', half: true },
  { name: 'avatarColor', label: 'Avatar colour', type: 'color', half: true },
  { name: 'active', type: 'checkbox', checkboxLabel: 'Active (can sign in)', half: true },
  { name: 'password', label: 'Password', type: 'password', hint: 'Set for new users; leave empty to keep the current one' },
];

const SCOPE_RANK = { own: 0, team: 1, all: 2 };
/** True when the role already allows everything an extra permission would add. */
export function roleHasGrant(meta, role, key) {
  const g = meta?.grants?.[key];
  const perms = meta?.permissions?.[role];
  if (!g || !perms) return false;
  if (g.scope) return SCOPE_RANK[meta.roles[role]?.scope] >= SCOPE_RANK[g.scope];
  return Object.entries(g.permissions || {}).every(([res, acts]) => acts.every((a) => perms[res]?.includes(a)));
}

/** Extra permissions on top of the role: only an admin or director sees and sets these. */
export const grantsField = {
  name: 'grants',
  label: 'Extra permissions on top of the role',
  hint: 'For a small team where one person does several jobs. Untick them as the team grows. The person sees the change next time they open the CRM.',
  type: 'checklist',
  options: (m, _c, v) => Object.entries(m?.grants || {}).map(([k, g]) => ({ value: k, label: g.label, hint: g.hint, included: roleHasGrant(m, v?.role, k) })),
  hidden: (v) => ['director', 'admin'].includes(v.role),
};
