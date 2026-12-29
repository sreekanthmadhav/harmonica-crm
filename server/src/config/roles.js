/**
 * Role-based access control for Harmonica CRM.
 *
 * Each role has:
 *  - label / description: shown in the UI
 *  - scope: which records the role sees by default
 *      'all'  -> every record
 *      'team' -> own records + records owned by people who report to them
 *      'own'  -> only records they own
 *  - permissions: resource -> list of actions
 *
 * Actions: read, create, update, delete, plus a few special ones
 * (convert, export, manage). Change this file to change who can do what;
 * the API and the UI both read from it.
 */
export const ROLES = {
  director: {
    label: 'Director',
    description: 'Full visibility of pipeline, revenue and team. Approves pricing.',
    scope: 'all',
  },
  admin: {
    label: 'Admin',
    description: 'Manages users, integrations and settings. Full data access.',
    scope: 'all',
  },
  bdm: {
    label: 'Business Development Manager',
    description: 'Owns key accounts and a sales team. Sees their team\'s records.',
    scope: 'team',
  },
  sales: {
    label: 'Sales Executive',
    description: 'Works own leads, deals and follow-ups.',
    scope: 'own',
  },
  marketing: {
    label: 'Marketing',
    description: 'Runs campaigns and nurture automations, owns lead intake.',
    scope: 'all',
  },
  technical: {
    label: 'Technical team',
    description: 'Site surveys, demos and technical calls that sales hands over. A CTO with engineers reporting to them sees their work too.',
    scope: 'team',
  },
  support: {
    label: 'Customer Success',
    description: 'Looks after installed customers, subscriptions and renewals.',
    scope: 'all',
  },
};

const ALL = ['read', 'create', 'update', 'delete'];
const RW = ['read', 'create', 'update'];
const R = ['read'];

export const PERMISSIONS = {
  director: {
    dashboard: R, companies: ALL, leads: [...ALL, 'convert', 'export'], accounts: [...ALL, 'export'],
    contacts: [...ALL, 'export'], deals: [...ALL, 'export'], activities: ALL,
    products: ALL, subscriptions: ALL, campaigns: ALL, automations: ALL,
    messages: [...RW], users: RW, integrations: R, reports: R, scripts: [...ALL, 'publish'],
  },
  admin: {
    dashboard: R, companies: ALL, leads: [...ALL, 'convert', 'export'], accounts: [...ALL, 'export'],
    contacts: [...ALL, 'export'], deals: [...ALL, 'export'], activities: ALL,
    products: ALL, subscriptions: ALL, campaigns: ALL, automations: ALL,
    messages: RW, users: [...ALL, 'manage'], integrations: [...R, 'update'], reports: R, scripts: [...ALL, 'publish'],
  },
  bdm: {
    dashboard: R, companies: R, leads: [...ALL, 'convert', 'export'], accounts: [...RW, 'export'],
    contacts: [...RW, 'export'], deals: [...RW, 'export'], activities: ALL,
    products: R, subscriptions: RW, campaigns: R, automations: R,
    messages: RW, users: R, integrations: R, reports: R, scripts: [...RW, 'publish'],
  },
  sales: {
    dashboard: R, companies: R, leads: [...RW, 'convert'], accounts: RW, contacts: RW, deals: RW,
    activities: ALL, products: R, subscriptions: R, campaigns: R, automations: R,
    messages: RW, users: R, integrations: [], reports: [], scripts: RW,
  },
  marketing: {
    dashboard: R, companies: R, leads: [...ALL, 'export'], accounts: R, contacts: [...RW, 'export'],
    deals: R, activities: RW, products: R, subscriptions: R, campaigns: ALL,
    automations: ALL, messages: RW, users: R, integrations: R, reports: R, scripts: [...ALL, 'publish'],
  },
  technical: {
    dashboard: R, companies: R, leads: RW, accounts: RW, contacts: RW, deals: RW, activities: ALL,
    products: R, subscriptions: R, campaigns: R, automations: R,
    messages: RW, users: R, integrations: [], reports: R, scripts: RW,
  },
  support: {
    dashboard: R, companies: R, leads: R, accounts: RW, contacts: RW, deals: R, activities: ALL,
    products: R, subscriptions: [...RW], campaigns: R, automations: R,
    messages: RW, users: R, integrations: [], reports: R, scripts: RW,
  },
};

/** Roles that always see every company, whatever their user record says. */
export const GROUP_ROLES = ['director', 'admin'];

export const ROLE_KEYS = Object.keys(ROLES);

/**
 * Extra permissions an admin or director can switch on for one person, on top of their role.
 * A small team can let one person do several jobs (for example Marketing also starting deals),
 * and switch them off again as the team grows, without changing anyone's role.
 * Each grant adds actions; it never takes any away. Scope grants widen which records the person sees.
 */
export const GRANTS = {
  start_deals: {
    label: 'Start deals from leads',
    hint: 'Turn a qualified lead into a deal in the pipeline',
    permissions: { leads: ['read', 'update', 'convert'], deals: RW, accounts: RW, contacts: RW },
  },
  deals: {
    label: 'Work on deals and the pipeline',
    hint: 'Move deals between stages, edit values, log won or lost',
    permissions: { deals: RW, accounts: RW, contacts: RW },
  },
  leads: {
    label: 'Add and work on leads',
    hint: 'Create leads, change their status and import lead lists',
    permissions: { leads: RW, contacts: RW },
  },
  campaigns: { label: 'Create and launch campaigns', hint: 'Campaigns to a list of contacts', permissions: { campaigns: ALL } },
  automations: { label: 'Manage automations', hint: 'Follow-up sequences that send by themselves', permissions: { automations: ALL } },
  products: { label: 'Add and change products and prices', hint: 'The product and price list used in deals', permissions: { products: ALL } },
  subscriptions: { label: 'Manage subscriptions and renewals', hint: 'After-sale subscriptions', permissions: { subscriptions: RW } },
  scripts: { label: 'Publish call scripts', hint: 'Make a script version the one the team uses', permissions: { scripts: [...RW, 'publish'] } },
  export: {
    label: 'Export data',
    hint: 'Download leads, accounts, contacts and deals as files',
    permissions: { leads: ['export'], accounts: ['export'], contacts: ['export'], deals: ['export'] },
  },
  reports: { label: 'See reports', hint: 'Dashboard numbers and reports', permissions: { reports: R } },
  see_team: { label: "See their team's records", hint: 'Records of the people who report to them', scope: 'team' },
  see_all: { label: "See everyone's records", hint: 'Every lead and deal, not only their own', scope: 'all' },
};
export const GRANT_KEYS = Object.keys(GRANTS);

const SCOPE_RANK = { own: 0, team: 1, all: 2 };
const grantsOf = (user) => (user?.grants || []).filter((g) => GRANTS[g]);

/** Which records a person sees: the wider of their role's scope and any scope grant. */
export function scopeOf(user) {
  let scope = ROLES[user?.role]?.scope || 'own';
  for (const g of grantsOf(user)) {
    const s = GRANTS[g].scope;
    if (s && SCOPE_RANK[s] > SCOPE_RANK[scope]) scope = s;
  }
  return scope;
}

/** A person's permissions: their role's, plus every extra permission switched on for them. */
export function permissionsFor(user) {
  const base = PERMISSIONS[user?.role] || {};
  const out = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, [...v]]));
  for (const g of grantsOf(user)) {
    for (const [res, acts] of Object.entries(GRANTS[g].permissions || {})) {
      out[res] = [...new Set([...(out[res] || []), ...acts])];
    }
  }
  return out;
}

/** can(user, resource, action) checks the person (role plus extras); can('sales', ...) checks a bare role. */
export function can(subject, resource, action) {
  if (typeof subject === 'string') return Boolean(PERMISSIONS[subject]?.[resource]?.includes(action));
  if (!subject?.grants?.length) return Boolean(PERMISSIONS[subject?.role]?.[resource]?.includes(action));
  return Boolean(permissionsFor(subject)[resource]?.includes(action));
}
