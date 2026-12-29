import { useState } from 'react';
import { Plus, Check, Minus } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import { Avatar, Badge, PageHeader, PageLoader, Tabs } from '../components/ui.jsx';
import { userFields, grantsField, roleHasGrant } from '../lib/schemas.js';
import { ROLE_STYLE } from '../lib/constants.js';
import { inr, relative, titleCase } from '../lib/format.js';
import { CompanyTag } from '../components/CompanySwitcher.jsx';

const ACTIONS = ['read', 'create', 'update', 'delete', 'convert', 'export', 'manage'];

function Matrix({ meta }) {
  const roles = Object.keys(meta.roles);
  const resources = Object.keys(meta.permissions[roles[0]]);
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr><th className="th">Area</th>{roles.map((r) => <th key={r} className="th text-center">{meta.roles[r].label}</th>)}</tr></thead>
        <tbody>
          <tr><td className="td text-neutral-500">Sees records</td>{roles.map((r) => <td key={r} className="td text-center"><Badge>{meta.roles[r].scope === 'all' ? 'Everyone\'s' : meta.roles[r].scope === 'team' ? 'Team\'s' : 'Own'}</Badge></td>)}</tr>
          {resources.map((res) => (
            <tr key={res}>
              <td className="td font-medium">{titleCase(res)}</td>
              {roles.map((r) => {
                const acts = meta.permissions[r][res] || [];
                return (
                  <td key={r} className="td text-center">
                    {acts.length ? <div className="flex flex-wrap justify-center gap-1">{ACTIONS.filter((a) => acts.includes(a)).map((a) => <span key={a} className={`text-[10.5px] px-1.5 rounded ${a === 'read' ? 'bg-neutral-100 text-neutral-600' : 'bg-emerald-50 text-emerald-700'}`}>{a}</span>)}</div> : <Minus size={14} className="inline text-neutral-300" />}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-4 py-3 text-[12px] text-neutral-500">Permissions live in <code className="bg-neutral-100 px-1 rounded">server/src/config/roles.js</code>. Change them there; the API and this screen both follow it. To let one person do more than their role, open them in People and tick extra permissions.</div>
    </div>
  );
}

export default function Team() {
  const { meta, can, session } = useAuth();
  const grantor = ['director', 'admin'].includes(session?.user?.role);
  const fields = grantor ? [...userFields.slice(0, -1), grantsField, userFields[userFields.length - 1]] : userFields;
  const extras = (u) => (u.grants || []).filter((g) => meta.grants?.[g] && !roleHasGrant(meta, u.role, g));
  const [tab, setTab] = useState('people');
  const [editing, setEditing] = useState(null);
  const { data, loading, reload } = useFetch('/users');
  if (loading && !data) return <PageLoader />;
  const users = data?.data || [];
  return (
    <div>
      <PageHeader kicker="Admin" title="Team & roles" subtitle="Who can sign in, what they can see, and who reports to whom"
        actions={can('users', 'create') && <button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> Add user</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'people', label: 'People', count: users.length }, { value: 'roles', label: 'Role permissions' }]} />
      {tab === 'roles' ? <Matrix meta={meta} /> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {users.map((u) => (
            <button key={u._id} disabled={!can('users', 'update')} onClick={() => setEditing(u)} className={`card p-5 text-left hover:border-neutral-400 transition ${u.active ? '' : 'opacity-50'}`}>
              <div className="flex items-center gap-3">
                <Avatar user={u} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">{u.name}</div>
                  <div className="text-[12.5px] text-neutral-500 truncate">{u.title || meta.roles[u.role]?.label}</div>
                </div>
                <Badge className={ROLE_STYLE[u.role]}>{meta.roles[u.role]?.label}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-y-1.5 mt-4 text-[12.5px]">
                <span className="text-neutral-500">Email</span><span className="truncate text-right">{u.email}</span>
                <span className="text-neutral-500">Reports to</span><span className="text-right">{u.manager?.name || '—'}</span>
                <span className="text-neutral-500">Territory</span><span className="text-right">{u.territory || '—'}</span>
                <span className="text-neutral-500">Monthly target</span><span className="text-right">{u.targets?.monthlyRevenue ? inr(u.targets.monthlyRevenue, { compact: true }) : '—'}</span>
                <span className="text-neutral-500">Last sign-in</span><span className="text-right">{u.lastLoginAt ? relative(u.lastLoginAt) : 'never'}</span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 pt-3 border-t border-neutral-100">{['director', 'admin'].includes(u.role) || !u.companies?.length ? <span className="text-[12px] text-neutral-500">All companies</span> : u.companies.map((c) => <CompanyTag key={c._id} company={c} />)}</div>
              {extras(u).length > 0 && (
                <div className="mt-3 pt-3 border-t border-neutral-100">
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500 mb-1.5">Also allowed</div>
                  <div className="flex flex-wrap gap-1.5">{extras(u).map((g) => <span key={g} className="text-[11.5px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{meta.grants[g].label}</span>)}</div>
                </div>
              )}
              {!u.active && <div className="mt-3 text-[12px] text-brand-700 flex items-center gap-1"><Check size={12} /> Disabled</div>}
            </button>
          ))}
        </div>
      )}
      <RecordDrawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? `Edit ${editing.name}` : 'Add user'} endpoint="/users" fields={fields} record={editing?._id ? editing : null}
        defaults={{ role: 'sales', active: true, avatarColor: '#2563eb' }} onSaved={reload}
        transform={(b) => { if (!b.password) delete b.password; if (!b.manager) b.manager = null; b.companies = (b.companies || []).map((c) => c?._id || c); if (!grantor) delete b.grants; else b.grants = (b.grants || []).filter((g) => !roleHasGrant(meta, b.role, g)); return b; }} />
    </div>
  );
}
