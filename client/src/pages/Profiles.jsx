import { useState } from 'react';
import { Pencil, Plus, Trash2, Target, Megaphone, Wrench, Shuffle, HelpCircle, UserRound, Repeat, Gauge, Route, AlertTriangle, Globe } from 'lucide-react';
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
const TODOS = [
  ['sales', 'Sales to-dos', Target],
  ['marketing', 'Marketing to-dos', Megaphone],
  ['product', 'Product to-dos', Wrench],
  ['crossSell', 'Cross-sell in the group', Shuffle],
];
const Kicker = ({ icon: Icon, children }) => <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1 flex items-center gap-1">{Icon && <Icon size={12} />}{children}</div>;

function Bullets({ items, ordered }) {
  if (!items?.length) return <div className="text-[13px] text-neutral-400">Not filled in yet</div>;
  const L = ordered ? 'ol' : 'ul';
  return <L className={`text-[13px] text-neutral-700 space-y-1 pl-4 ${ordered ? 'list-decimal' : 'list-disc'}`}>{items.map((x) => <li key={x}>{x}</li>)}</L>;
}

function Persona({ p, onEdit, onRemove }) {
  const [label, cls] = AUDIENCE[p.audience || 'buyer'];
  return (
    <div className="card p-4 flex flex-col">
      <div className="flex items-start gap-2.5">
        <span className="h-9 w-9 rounded-lg bg-neutral-900 text-white grid place-items-center shrink-0"><UserRound size={17} /></span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[14.5px] leading-5">{p.name}</div>
          <div className="text-[12px] text-neutral-500">{[p.role, p.segment].filter(Boolean).join(' · ')}</div>
        </div>
        <Badge className={cls}>{label}</Badge>
        {onEdit && <button className="btn-ghost h-7 px-1.5" title="Edit persona" onClick={onEdit}><Pencil size={14} /></button>}
        {onRemove && <button className="btn-ghost h-7 px-1.5" title="Remove persona" onClick={onRemove}><Trash2 size={14} /></button>}
      </div>
      {p.description && <p className="text-[13px] text-neutral-700 mt-3">{p.description}</p>}
      <div className="grid sm:grid-cols-2 gap-x-4">
        {[['What they want', p.goals], ['What hurts', p.pains], ['Buying triggers', p.triggers], ['Objections', p.objections]].map(([t, items]) => (items?.length ? (
          <div key={t} className="mt-3"><Kicker>{t}</Kicker><Bullets items={items} /></div>
        ) : null))}
      </div>
      {p.channels?.length > 0 && <div className="mt-3"><Kicker>Where to reach them</Kicker><div className="flex flex-wrap gap-1">{p.channels.map((c) => <Badge key={c}>{c}</Badge>)}</div></div>}
      <div className="mt-auto pt-3 space-y-2">
        {p.offer && <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-[13px]"><span className="font-semibold text-brand-700">Lead with: </span>{p.offer}</div>}
        {p.firstStep && <div className="text-[13px]"><span className="font-semibold">First step: </span>{p.firstStep}</div>}
      </div>
    </div>
  );
}

const lines = (v) => (v || []).join('\n');
const unlines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function Editor({ company, onClose, onSaved }) {
  const toast = useToast();
  const [p, setP] = useState(() => JSON.parse(JSON.stringify(company.profile || {})));
  const personas = p.personas || [];
  const text = (k, rows = 2) => <textarea className="input" rows={rows} value={p[k] || ''} onChange={(e) => setP({ ...p, [k]: e.target.value })} />;
  const list = (k, rows = 4) => <textarea className="input" rows={rows} value={lines(p[k])} onChange={(e) => setP({ ...p, [k]: unlines(e.target.value) })} />;
  const setPersona = (i, patch) => setP({ ...p, personas: personas.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const rc = p.returningCustomers || {};
  const save = async () => {
    try {
      await api.patch(`/companies/${company._id}`, { profile: p });
      toast('Profile saved');
      onSaved();
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <Drawer open onClose={onClose} title={`${company.name}: business and customer profile`} subtitle="One item per line in the lists" width="max-w-3xl"
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}>
      <div className="grid grid-cols-2 gap-4">
        <Field label="What the business does" className="col-span-2">{text('summary', 3)}</Field>
        <Field label="How it makes money" className="col-span-2">{text('businessModel')}</Field>
        <Field label="How customers buy" className="col-span-2">{text('howTheyBuy')}</Field>
        <Field label="Ideal customer" className="col-span-2">{text('idealCustomer')}</Field>
        <Field label="Segments" className="col-span-2" hint="One per line, as Name: description">
          <textarea className="input" rows={4} value={(p.segments || []).map((s) => (s.description ? `${s.name}: ${s.description}` : s.name)).join('\n')}
            onChange={(e) => setP({ ...p, segments: unlines(e.target.value).map((l) => { const [name, ...rest] = l.split(':'); return { name: name.trim(), description: rest.join(':').trim() }; }) })} />
        </Field>
        <Field label="Why customers buy">{list('valueProps')}</Field>
        <Field label="Qualification questions">{list('qualification')}</Field>
        <Field label="How we sell">{text('salesMotion', 3)}</Field>
        <Field label="Sales cycle">{text('salesCycle', 3)}</Field>
        <Field label="Customer journey (stages in order)" className="col-span-2">{list('journey', 4)}</Field>
        <Field label="Returning customer means" className="col-span-2"><input className="input" value={rc.definition || ''} onChange={(e) => setP({ ...p, returningCustomers: { ...rc, definition: e.target.value } })} /></Field>
        <Field label="How we treat returning customers" className="col-span-2"><textarea className="input" rows={4} value={lines(rc.treatment)} onChange={(e) => setP({ ...p, returningCustomers: { ...rc, treatment: unlines(e.target.value) } })} /></Field>
        {TODOS.map(([k, l]) => <Field key={k} label={l}>{list(k)}</Field>)}
        <Field label="KPIs to track">{list('kpis', 3)}</Field>
        <Field label="Website fixes">{list('websiteFixes', 3)}</Field>
      </div>
      <div className="kicker mt-6 mb-2">Personas</div>
      <div className="space-y-3">
        {personas.map((x, i) => (
          <div key={x.key || i} className="rounded-xl border border-neutral-200 p-3 grid grid-cols-2 gap-3">
            <Field label="Name"><input className="input" value={x.name || ''} onChange={(e) => setPersona(i, { name: e.target.value })} /></Field>
            <div className="flex gap-2 items-end">
              <Field label="Audience" className="flex-1">
                <select className="input" value={x.audience || 'buyer'} onChange={(e) => setPersona(i, { audience: e.target.value })}>
                  <option value="buyer">Buyer</option><option value="partner">Partner</option><option value="user">User, not buyer</option>
                </select>
              </Field>
              <button className="btn-ghost h-9" title="Remove persona" onClick={() => setP({ ...p, personas: personas.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
            </div>
            <Field label="Role"><input className="input" value={x.role || ''} onChange={(e) => setPersona(i, { role: e.target.value })} /></Field>
            <Field label="Segment"><input className="input" value={x.segment || ''} onChange={(e) => setPersona(i, { segment: e.target.value })} /></Field>
            <Field label="Who they are" className="col-span-2"><textarea className="input" rows={2} value={x.description || ''} onChange={(e) => setPersona(i, { description: e.target.value })} /></Field>
            {[['goals', 'What they want'], ['pains', 'What hurts'], ['triggers', 'Buying triggers'], ['objections', 'Objections'], ['channels', 'Where to reach them']].map(([k, l]) => (
              <Field key={k} label={l}><textarea className="input" rows={3} value={lines(x[k])} onChange={(e) => setPersona(i, { [k]: unlines(e.target.value) })} /></Field>
            ))}
            <Field label="First step"><input className="input" value={x.firstStep || ''} onChange={(e) => setPersona(i, { firstStep: e.target.value })} /></Field>
            <Field label="Lead with (offer)" className="col-span-2"><input className="input" value={x.offer || ''} onChange={(e) => setPersona(i, { offer: e.target.value })} /></Field>
          </div>
        ))}
      </div>
      <button className="btn-outline btn-sm mt-3" onClick={() => setP({ ...p, personas: [...personas, { name: '', audience: 'buyer' }] })}><Plus size={14} /> Add persona</button>
    </Drawer>
  );
}

const PERSONA_LISTS = [['goals', 'What they want'], ['pains', 'What hurts'], ['triggers', 'Buying triggers'], ['objections', 'Objections'], ['channels', 'Where to reach them']];

/** Add or edit one persona of one company. */
function PersonaEditor({ company, index, onClose, onSaved }) {
  const toast = useToast();
  const all = company.profile?.personas || [];
  const [x, setX] = useState(() => (index == null ? { name: '', audience: 'buyer' } : { ...all[index] }));
  const set = (patch) => setX({ ...x, ...patch });
  const save = async () => {
    if (!x.name?.trim()) return toast('Give the persona a name', 'error');
    const personas = index == null ? [...all, x] : all.map((p, j) => (j === index ? x : p));
    try {
      await api.patch(`/companies/${company._id}`, { profile: { ...(company.profile || {}), personas } });
      toast(index == null ? 'Persona added' : 'Persona saved');
      onSaved();
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <Drawer open onClose={onClose} width="max-w-2xl" title={index == null ? `New persona for ${company.shortName || company.name}` : `Edit persona: ${all[index]?.name}`}
      subtitle="One item per line in the lists. The persona can then be picked on leads, deals, contacts and call scripts."
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Name"><input className="input" value={x.name || ''} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Plant owner, 50–200 staff" /></Field>
        <Field label="Audience">
          <select className="input" value={x.audience || 'buyer'} onChange={(e) => set({ audience: e.target.value })}>
            <option value="buyer">Buyer</option><option value="partner">Partner</option><option value="user">User, not buyer</option>
          </select>
        </Field>
        <Field label="Role"><input className="input" value={x.role || ''} onChange={(e) => set({ role: e.target.value })} placeholder="e.g. Decides and pays" /></Field>
        <Field label="Segment"><input className="input" value={x.segment || ''} onChange={(e) => set({ segment: e.target.value })} /></Field>
        <Field label="Who they are" className="col-span-2"><textarea className="input" rows={2} value={x.description || ''} onChange={(e) => set({ description: e.target.value })} /></Field>
        {PERSONA_LISTS.map(([k, l]) => (
          <Field key={k} label={l}><textarea className="input" rows={3} value={lines(x[k])} onChange={(e) => set({ [k]: unlines(e.target.value) })} /></Field>
        ))}
        <Field label="First step"><input className="input" value={x.firstStep || ''} onChange={(e) => set({ firstStep: e.target.value })} /></Field>
        <Field label="Lead with (offer)" className="col-span-2"><input className="input" value={x.offer || ''} onChange={(e) => set({ offer: e.target.value })} /></Field>
      </div>
    </Drawer>
  );
}

export default function Profiles() {
  const { can } = useAuth();
  const { companies, company: selected, reload } = useCompany();
  const [pick, setPick] = useState(selected?._id || companies[0]?._id);
  const [editing, setEditing] = useState(false);
  const [personaEdit, setPersonaEdit] = useState(null);
  const toast = useToast();
  const c = companies.find((x) => x._id === pick) || companies[0];
  if (!c) return <Empty title="No companies yet" />;
  const p = c.profile || {};
  const rc = p.returningCustomers || {};
  const canEdit = can('companies', 'update');
  const removePersona = async (i) => {
    const x = p.personas[i];
    if (!window.confirm(`Remove the persona "${x.name}" from ${c.name}? Leads and deals that use it keep the label.`)) return;
    try {
      await api.patch(`/companies/${c._id}`, { profile: { ...p, personas: p.personas.filter((_, j) => j !== i) } });
      toast('Persona removed');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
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

      {p.openDecision && (
        <div className="card p-4 mb-4 flex items-start gap-3 !bg-amber-50 !border-amber-200 text-[13.5px] text-amber-950">
          <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
          <div><span className="font-semibold">Decision needed. </span>{p.openDecision}</div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-3 mb-3"><CompanyMark company={c} size={40} /><div><div className="font-semibold text-lg leading-5">{c.name}</div><div className="text-[12.5px] text-neutral-500">{c.domain}</div></div></div>
          <p className="text-[14px] text-neutral-800">{p.summary || c.description}</p>
          {p.idealCustomer && <div className="mt-3 rounded-lg bg-neutral-50 border border-neutral-200 px-3 py-2 text-[13px]"><span className="font-semibold">Ideal customer: </span>{p.idealCustomer}</div>}
          <div className="grid md:grid-cols-2 gap-4 mt-4 text-[13px]">
            {p.businessModel && <div><Kicker>How it makes money</Kicker><p className="text-neutral-700">{p.businessModel}</p></div>}
            {p.howTheyBuy && <div><Kicker>How customers buy</Kicker><p className="text-neutral-700">{p.howTheyBuy}</p></div>}
            {p.twoSided && <div className="md:col-span-2"><Kicker>Two-sided business</Kicker><p className="text-neutral-700">{p.twoSided}</p></div>}
          </div>
          {p.segments?.length > 0 && (
            <div className="mt-4"><Kicker>Segments</Kicker>
              <div className="grid md:grid-cols-2 gap-2">{p.segments.map((s) => <div key={s.name || s} className="rounded-lg border border-neutral-200 px-3 py-2 text-[13px]"><div className="font-medium">{s.name || s}</div>{s.description && <div className="text-neutral-500 text-[12.5px]">{s.description}</div>}</div>)}</div>
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div><Kicker>Why customers buy</Kicker><Bullets items={p.valueProps} /></div>
            <div><Kicker icon={HelpCircle}>Qualification questions</Kicker><Bullets items={p.qualification} ordered /></div>
          </div>
          {p.referenceCustomers?.length > 0 && <div className="mt-4"><Kicker>Reference customers</Kicker><Bullets items={p.referenceCustomers} /></div>}
          {p.note && <p className="mt-4 text-[12.5px] text-neutral-500 italic">{p.note}</p>}
        </div>
        <div className="card p-5 space-y-4 text-[13px]">
          <div><Kicker icon={Target}>How we sell</Kicker><p className="text-neutral-700">{p.salesMotion || '—'}</p></div>
          <div><Kicker>Sales cycle</Kicker><p className="text-neutral-700">{p.salesCycle || '—'}</p></div>
          <div><Kicker icon={Repeat}>Returning customers</Kicker>{rc.definition && <p className="text-neutral-700 mb-1.5">{rc.definition}</p>}<Bullets items={rc.treatment} /></div>
          <div><Kicker icon={Gauge}>KPIs</Kicker><div className="flex flex-wrap gap-1">{(p.kpis || []).map((k) => <Badge key={k}>{k}</Badge>)}</div></div>
        </div>
      </div>

      {(c.pipeline?.length > 0 || c.delivery?.length > 0) && (
        <div className="card p-5 mb-4 grid md:grid-cols-2 gap-5">
          <div>
            <Kicker icon={Target}>How a {(c.terms?.deal || 'deal').toLowerCase()} moves in the CRM</Kicker>
            <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[12.5px]">
              {c.pipeline.map((st) => <span key={st.key} className="rounded-md border border-neutral-200 px-2 py-0.5">{st.label}</span>)}
              <span className="rounded-md border px-2 py-0.5 bg-emerald-50 border-emerald-200 text-emerald-800">Won</span>
            </div>
          </div>
          <div>
            <Kicker icon={Repeat}>After the sale</Kicker>
            <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[12.5px]">
              {(c.delivery || []).map((d, i) => <span key={d.key} className="rounded-md border border-emerald-200 bg-emerald-50/50 px-2 py-0.5"><span className="text-neutral-400 mr-1">{i + 1}</span>{d.label}</span>)}
            </div>
          </div>
        </div>
      )}

      {p.journey?.length > 0 && (
        <div className="card p-5 mb-4">
          <Kicker icon={Route}>Customer journey</Kicker>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {p.journey.map((j, i) => (
              <span key={j} className="inline-flex items-center gap-1.5 text-[12.5px]">
                <span className={`rounded-md border px-2 py-0.5 ${j === 'Won' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'border-neutral-200'}`}>{j}</span>
                {i < p.journey.length - 1 && <span className="text-neutral-300">›</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-2 mt-6">
        <div className="kicker">Personas ({p.personas?.length || 0})</div>
        {canEdit && <button className="btn-outline btn-sm" onClick={() => setPersonaEdit({ index: null })}><Plus size={14} /> Add persona</button>}
      </div>
      {p.personas?.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{p.personas.map((x, i) => (
          <Persona key={x.key || i} p={x}
            onEdit={canEdit ? () => setPersonaEdit({ index: i }) : undefined}
            onRemove={canEdit ? () => removePersona(i) : undefined} />
        ))}</div>
      ) : <Empty title="No personas yet" hint="Add the people who buy from this company." />}

      <div className="kicker mb-2 mt-6">To-dos and cross-sell</div>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {TODOS.map(([k, l, Icon]) => (
          <div key={k} className="card p-4"><div className="font-semibold text-[13.5px] mb-2 flex items-center gap-2"><Icon size={15} className="text-brand-600" />{l}</div><Bullets items={p[k]} /></div>
        ))}
      </div>
      {p.websiteFixes?.length > 0 && (
        <div className="card p-4 mt-4"><div className="font-semibold text-[13.5px] mb-2 flex items-center gap-2"><Globe size={15} className="text-brand-600" />Website fixes noticed</div><Bullets items={p.websiteFixes} /></div>
      )}

      {editing && <Editor company={c} onClose={() => setEditing(false)} onSaved={reload} />}
      {personaEdit && <PersonaEditor company={c} index={personaEdit.index} onClose={() => setPersonaEdit(null)} onSaved={reload} />}
    </div>
  );
}
