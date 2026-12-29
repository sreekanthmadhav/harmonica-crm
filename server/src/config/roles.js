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

export function can(role, resource, action) {
  return Boolean(PERMISSIONS[role]?.[resource]?.includes(action));
}
