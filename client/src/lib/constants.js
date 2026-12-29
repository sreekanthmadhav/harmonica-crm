/** Lead status names as people say them ('unqualified' is shown as Not a fit). */
export const LEAD_STATUS_LABEL = { new: 'New', contacted: 'Contacted', qualified: 'Qualified', unqualified: 'Not a fit', converted: 'Deal started', nurturing: 'Contacted' };

export const LEAD_STATUS_STYLE = {
  new: 'bg-sky-50 text-sky-700 border-sky-200',
  contacted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  qualified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  unqualified: 'bg-neutral-100 text-neutral-500 border-neutral-200',
  converted: 'bg-ink text-white border-ink',
};

const STAGE_PALETTE = ['#94a3b8', '#1e88e5', '#f9a825', '#7c3aed', '#e65100', '#0891b2', '#db2777', '#65a30d'];

/** Colour for a stage: fixed for won/lost, otherwise by its position in the company's pipeline. */
export function stageColor(key, stages = []) {
  if (key === 'won') return '#16a34a';
  if (key === 'lost') return '#9ca3af';
  const i = stages.findIndex((s) => s.key === key);
  return STAGE_COLOR[key] && i < 0 ? STAGE_COLOR[key] : STAGE_PALETTE[(i < 0 ? 0 : i) % STAGE_PALETTE.length];
}

export const STAGE_COLOR = {
  discovery: '#94a3b8',
  site_survey: '#1e88e5',
  pilot: '#f9a825',
  proposal: '#7c3aed',
  negotiation: '#e65100',
  won: '#16a34a',
  lost: '#9ca3af',
};

export const ROLE_STYLE = {
  director: 'bg-ink text-white border-ink',
  admin: 'bg-neutral-700 text-white border-neutral-700',
  bdm: 'bg-brand-50 text-brand-700 border-brand-100',
  technical: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  sales: 'bg-blue-50 text-blue-700 border-blue-200',
  marketing: 'bg-pink-50 text-pink-700 border-pink-200',
  support: 'bg-cyan-50 text-cyan-700 border-cyan-200',
};

export const MSG_STATUS_STYLE = {
  queued: 'bg-amber-50 text-amber-700 border-amber-200',
  sending: 'bg-amber-50 text-amber-700 border-amber-200',
  sent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  skipped: 'bg-neutral-100 text-neutral-500 border-neutral-200',
  cancelled: 'bg-neutral-100 text-neutral-500 border-neutral-200',
};

export const SUB_STATUS_STYLE = {
  trial: 'bg-sky-50 text-sky-700 border-sky-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  past_due: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-neutral-100 text-neutral-500 border-neutral-200',
};

export const CAMPAIGN_STATUS_STYLE = {
  draft: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  running: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-ink text-white border-ink',
  paused: 'bg-amber-50 text-amber-700 border-amber-200',
};

export const ACCOUNT_TYPE_STYLE = {
  prospect: 'bg-sky-50 text-sky-700 border-sky-200',
  customer: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  partner: 'bg-violet-50 text-violet-700 border-violet-200',
  channel: 'bg-amber-50 text-amber-700 border-amber-200',
  churned: 'bg-neutral-100 text-neutral-500 border-neutral-200',
};

/** Customer tier across the whole group (computed from won deals; rules in server/src/seed/profiles.js TIERS). */
export const TIER_STYLE = {
  prospect: 'bg-neutral-50 text-neutral-600 border-neutral-200',
  customer: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  repeat: 'bg-sky-50 text-sky-700 border-sky-200',
  group: 'bg-violet-50 text-violet-700 border-violet-200',
  key: 'bg-neutral-900 text-white border-neutral-900',
};
export const TIER_LABEL = { prospect: 'Prospect', customer: 'New customer', repeat: 'Repeat customer', group: 'Group customer', key: 'Key account' };
export const TIER_HINT = {
  prospect: 'No won deal yet',
  customer: 'One won deal',
  repeat: 'Two or more won deals with one company',
  group: 'Has bought from two or more companies in the group',
  key: 'Three or more won deals, or ₹10 lakh or more in total',
};
