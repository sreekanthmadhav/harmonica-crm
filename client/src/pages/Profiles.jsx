import { useState } from 'react';
import { Pencil, Plus, Trash2, Target, Megaphone, Wrench, Shuffle, HelpCircle, UserRound, Repeat, Gauge } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Badge, Drawer, Field, PageHeader, Empty } from '../components/ui.jsx';
import { CompanyMark } from '../components/CompanySwitcher.jsx';

const AUDIENCE = {
  buyer: ['Buyer', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
  partner: ['Partner', 'bg-violet-50 text-violet-700 border-violet-200'],
  user: ['User, not buyer', 'bg-sky-50 text-sky-700 border-sky-200'],
};
const LISTS = [
  ['salesTodos', 'Sales to-dos', Target],
  ['marketingTodos', 'Marketing to-dos', Megaphone],
  ['productTodos', 'Product to-dos', Wrench],
  ['crossSell', 'Cross-sell in the group', Shuffle],
];

function Bullets({ items, ordered }) {
  if (!items?.length) return <div className="text-[13px] text-neutral-400">Not filled in yet</div>;
  const L = ordered ? 'ol' : 'ul';
  return <L className={`text-[13px] text-neutral-700 space-y-1 pl-4 ${ordered ? 'list-decimal' : 'list-disc'}`}>{items.map((x) => <li key={x}>{x}</li>)}</L>;
}

function Persona({ p }) {
  const [label, cls] = AUDIENCE[p.audience || 'buyer'];
  return (
    <div className="card p-4 flex flex-col">
      <div className="flex items-start gap-2.5">
        <span className="h-9 w-9 rounded-lg bg-neutral-900 text-white grid place-items-center shrink-0"><UserRound size={17} /></span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[14.5px] leading-5">{p.name}</div>
          <div className="text-[12px] text-neutral-500">{p.role}</div>
        </div>
        <Badge className={cls}>{label}</Badge>
      </div>
      {p.description && <p className="text-[13px] text-neutral-700 mt-3">{p.description}</p>}
      <div className="grid sm:grid-cols-2 gap-x-4">
        {[['What hurts', p.pains], ['What they want', p.goals], ['Buying triggers', p.triggers]].map(([t, items]) => items?.length ? (
          <div key={t} className="mt-3"><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1">{t}</div><Bullets items={items} /></div>
        ) : null)}
        {p.channels?.length > 0 && <div className="mt-3"><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1">Where to reach them</div><div className="flex flex-wrap gap-1">{p.channels.map((c) => <Badge key={c}>{c}</Badge>)}</div></div>}
      </div>
      {p.offer && <div className="mt-auto pt-3"><div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-[13px]"><span className="font-semibold text-brand-700">Lead with: </span>{p.offer}</div></div>}
    </div>
  );
}

const lines = (v) => (v || []).join('\n');
const unlines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function Editor({ company, onClose, onSaved }) {
  const toast = useToast();
  const [profile, setProfile] = useState({ ...(company.profile || {}) });
  const [personas, setPersonas] = useState((company.personas || []).map((p) => ({ ...p })));
  const text = (k, rows = 2) => <textarea className="input" rows={rows} value={profile[k] || ''} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} />;
  const list = (k, rows = 4) => <textarea className="input" rows={rows} value={lines(profile[k])} onChange={(e) => setProfile({ ...profile, [k]: unlines(e.target.value) })} />;
  const setP = (i, patch) => setPersonas(personas.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const save = async () => {
    try {
      await api.patch(`/companies/${company._id}`, { profile, personas });
      toast('Profile saved');
      onSaved();
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <Drawer open onClose={onClose} title={`${company.name}: customer profile`} subtitle="One item per line in the lists" width="max-w-3xl"
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}>
      <div className="grid grid-cols-2 gap-4">
        <Field label="What the business does" className="col-span-2">{text('summary', 3)}</Field>
        <Field label="Ideal customer" className="col-span-2">{text('idealCustomer')}</Field>
        <Field label="Segments">{list('segments')}</Field>
        <Field label="Why customers buy">{list('valueProps')}</Field>
        <Field label="How we sell" className="col-span-2">{text('salesMotion')}</Field>
        <Field label="Sales cycle">{text('salesCycle')}</Field>
        <Field label="How we keep customers">{text('retention')}</Field>
        <Field label="Qualification questions" className="col-span-2">{list('qualification', 5)}</Field>
        {LISTS.map(([k, l]) => <Field key={k} label={l}>{list(k)}</Field>)}
        <Field label="KPIs to track" className="col-span-2">{list('keyMetrics', 3)}</Field>
      </div>
      <div className="kicker mt-6 mb-2">Personas</div>
      <div className="space-y-3">
        {personas.map((p, i) => (
          <div key={i} className="rounded-xl border border-neutral-200 p-3 grid grid-cols-2 gap-3">
            <Field label="Name"><input className="input" value={p.name || ''} onChange={(e) => setP(i, { name: e.target.value })} /></Field>
            <div className="flex gap-2 items-end">
              <Field label="Audience" className="flex-1">
                <select className="input" value={p.audience || 'buyer'} onChange={(e) => setP(i, { audience: e.target.value })}>
                  <option value="buyer">Buyer</option><option value="partner">Partner</option><option value="user">User, not buyer</option>
                </select>
              </Field>
              <button className="btn-ghost h-9" title="Remove persona" onClick={() => setPersonas(personas.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
            </div>
            <Field label="Role"><input className="input" value={p.role || ''} onChange={(e) => setP(i, { role: e.target.value })} /></Field>
            <Field label="Segment"><input className="input" value={p.segment || ''} onChange={(e) => setP(i, { segment: e.target.value })} /></Field>
            <Field label="Description" className="col-span-2"><textarea className="input" rows={2} value={p.description || ''} onChange={(e) => setP(i, { description: e.target.value })} /></Field>
            {[['pains', 'What hurts'], ['goals', 'What they want'], ['triggers', 'Buying triggers'], ['channels', 'Where to reach them']].map(([k, l]) => (
              <Field key={k} label={l}><textarea className="input" rows={3} value={lines(p[k])} onChange={(e) => setP(i, { [k]: unlines(e.target.value) })} /></Field>
            ))}
            <Field label="Lead with (offer)" className="col-span-2"><input className="input" value={p.offer || ''} onChange={(e) => setP(i, { offer: e.target.value })} /></Field>
          </div>
        ))}
      </div>
      <button className="btn-outline btn-sm mt-3" onClick={() => setPersonas([...personas, { name: '', audience: 'buyer' }])}><Plus size={14} /> Add persona</button>
    </Drawer>
  );
}

export default function Profiles() {
  const { can } = useAuth();
  const { companies, company: selected, reload } = useCompany();
  const [pick, setPick] = useState(selected?._id || companies[0]?._id);
  const [editing, setEditing] = useState(false);
  const c = companies.find((x) => x._id === pick) || companies[0];
  if (!c) return <Empty title="No companies yet" />;
  const p = c.profile || {};
  return (
    <div>
      <PageHeader kicker="Sell" title="Customer profiles" subtitle="Who each company sells to, how we win them, and how we keep them. Read this before the first call."
        actions={can('companies', 'update') && <button className="btn-outline" onClick={() => setEditing(true)}><Pencil size={15} /> Edit {c.shortName || c.name}</button>} />

      {companies.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {companies.map((x) => (
            <button key={x._id} onClick={() => setPick(x._id)} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[13.5px] font-medium transition ${x._id === c._id ? 'border-neutral-900 bg-white shadow-sm' : 'border-neutral-200 bg-white/60 text-neutral-600 hover:border-neutral-300'}`}>
              <CompanyMark company={x} size={22} />{x.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-3 mb-3"><CompanyMark company={c} size={40} /><div><div className="font-semibold text-lg leading-5">{c.name}</div><div className="text-[12.5px] text-neutral-500">{c.domain}</div></div></div>
          <p className="text-[14px] text-neutral-800">{p.summary || c.description}</p>
          {p.idealCustomer && <div className="mt-3 rounded-lg bg-neutral-50 border border-neutral-200 px-3 py-2 text-[13px]"><span className="font-semibold">Ideal customer: </span>{p.idealCustomer}</div>}
          {p.segments?.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">{p.segments.map((s) => <Badge key={s}>{s}</Badge>)}</div>}
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1">Why customers buy</div><Bullets items={p.valueProps} /></div>
            <div><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1 flex items-center gap-1"><HelpCircle size={12} />Qualification questions</div><Bullets items={p.qualification} ordered /></div>
          </div>
        </div>
        <div className="card p-5 space-y-4 text-[13px]">
          <div><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1 flex items-center gap-1"><Target size={12} />How we sell</div><p className="text-neutral-700">{p.salesMotion || '—'}</p></div>
          <div><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1">Sales cycle</div><p className="text-neutral-700">{p.salesCycle || '—'}</p></div>
          <div><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1 flex items-center gap-1"><Repeat size={12} />How we keep customers</div><p className="text-neutral-700">{p.retention || '—'}</p></div>
          <div><div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1 flex items-center gap-1"><Gauge size={12} />KPIs</div><div className="flex flex-wrap gap-1">{(p.keyMetrics || []).map((k) => <Badge key={k}>{k}</Badge>)}</div></div>
        </div>
      </div>

      <div className="kicker mb-2 mt-6">Personas</div>
      {c.personas?.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{c.personas.map((x) => <Persona key={x.key} p={x} />)}</div>
      ) : <Empty title="No personas yet" hint="Add the people who buy from this company." />}

      <div className="kicker mb-2 mt-6">To-dos and cross-sell</div>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {LISTS.map(([k, l, Icon]) => (
          <div key={k} className="card p-4"><div className="font-semibold text-[13.5px] mb-2 flex items-center gap-2"><Icon size={15} className="text-brand-600" />{l}</div><Bullets items={p[k]} /></div>
        ))}
      </div>

      {editing && <Editor company={c} onClose={() => setEditing(false)} onSaved={reload} />}
    </div>
  );
}
