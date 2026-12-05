import { useEffect, useState } from 'react';
import { Plus, Pencil, Globe, ArrowUp, ArrowDown, Trash2, Package, Users2, KanbanSquare, FlaskConical } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Badge, Drawer, Field, PageHeader, PageLoader } from '../components/ui.jsx';
import { CompanyMark } from '../components/CompanySwitcher.jsx';
import { stageColor } from '../lib/constants.js';

const BLANK = { name: '', shortName: '', domain: '', website: '', tagline: '', description: '', brandColor: '#2563eb', logoUrl: '', email: '', phone: '', gstin: '', sortOrder: 10, active: true, useCases: [], pipeline: [{ label: 'New', probability: 10 }, { label: 'Qualified', probability: 30 }, { label: 'Proposal sent', probability: 60 }, { label: 'Negotiation', probability: 80 }] };

function Editor({ value, onClose, onSaved }) {
  const toast = useToast();
  const [c, setC] = useState(value);
  const set = (k) => (e) => setC({ ...c, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setStage = (i, patch) => setC({ ...c, pipeline: c.pipeline.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const move = (i, d) => {
    const p = [...c.pipeline];
    [p[i], p[i + d]] = [p[i + d], p[i]];
    setC({ ...c, pipeline: p });
  };
  const save = async () => {
    try {
      const body = { ...c, sortOrder: Number(c.sortOrder) || 0 };
      delete body._id; delete body.id; delete body.createdAt; delete body.updatedAt;
      if (c._id) await api.patch(`/companies/${c._id}`, body);
      else await api.post('/companies', body);
      toast('Company saved');
      onSaved();
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <Drawer open onClose={onClose} title={c._id ? `Edit ${c.name}` : 'Add company'} width="max-w-2xl" footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={!c.name}>Save</button></>}>
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 flex items-center gap-3 rounded-xl bg-neutral-50 p-3"><CompanyMark company={c} size={44} /><div><div className="font-semibold">{c.name || 'New company'}</div><div className="text-[12px] text-neutral-500">{c.domain || 'domain.com'}</div></div></div>
        <Field label="Company name *" className="col-span-2"><input className="input" value={c.name} onChange={set('name')} /></Field>
        <Field label="Short name"><input className="input" value={c.shortName || ''} onChange={set('shortName')} /></Field>
        <Field label="Domain" hint="e.g. harmonicaenergy.com"><input className="input" value={c.domain || ''} onChange={set('domain')} /></Field>
        <Field label="Website"><input className="input" value={c.website || ''} onChange={set('website')} placeholder="https://" /></Field>
        <Field label="Brand colour"><div className="flex gap-2"><input type="color" className="h-9 w-12 rounded border border-neutral-300" value={c.brandColor || '#111111'} onChange={set('brandColor')} /><input className="input" value={c.brandColor || ''} onChange={set('brandColor')} /></div></Field>
        <Field label="Logo URL" className="col-span-2" hint="Square image works best. Leave empty to show initials."><input className="input" value={c.logoUrl || ''} onChange={set('logoUrl')} /></Field>
        <Field label="Tagline" className="col-span-2"><input className="input" value={c.tagline || ''} onChange={set('tagline')} /></Field>
        <Field label="Description" className="col-span-2"><textarea className="input" rows={2} value={c.description || ''} onChange={set('description')} /></Field>
        <Field label="Sales email"><input className="input" value={c.email || ''} onChange={set('email')} /></Field>
        <Field label="Phone"><input className="input" value={c.phone || ''} onChange={set('phone')} /></Field>
        <Field label="GSTIN"><input className="input" value={c.gstin || ''} onChange={set('gstin')} /></Field>
        <Field label="Order in switcher"><input type="number" className="input" value={c.sortOrder ?? 0} onChange={set('sortOrder')} /></Field>
        <Field label="Use cases / interests (comma separated)" className="col-span-2" hint="Shown as chips on leads and deals of this company">
          <input className="input" value={(c.useCases || []).join(', ')} onChange={(e) => setC({ ...c, useCases: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
        </Field>
        <div className="col-span-2">
          <div className="kicker mb-2">Sales pipeline stages</div>
          <div className="text-[12px] text-neutral-500 mb-3">Open stages in order. Won and Lost are always added at the end. Renaming a stage keeps its deals; deleting a stage that has deals leaves those deals unplaced on the board.</div>
          <div className="space-y-2">
            {c.pipeline.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full shrink-0" style={{ background: stageColor(s.key, c.pipeline) }} />
                <input className="input flex-1" value={s.label} onChange={(e) => setStage(i, { label: e.target.value })} placeholder="Stage name" />
                <input type="number" min={0} max={99} className="input !w-20 text-right" value={s.probability} onChange={(e) => setStage(i, { probability: Number(e.target.value) })} title="Win probability %" />
                <span className="text-[12px] text-neutral-400">%</span>
                <button className="p-1.5 hover:bg-neutral-100 rounded disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
                <button className="p-1.5 hover:bg-neutral-100 rounded disabled:opacity-30" disabled={i === c.pipeline.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
                <button className="p-1.5 hover:bg-neutral-100 rounded disabled:opacity-30" disabled={c.pipeline.length < 2} onClick={() => setC({ ...c, pipeline: c.pipeline.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          <button className="btn-outline btn-sm mt-3" onClick={() => setC({ ...c, pipeline: [...c.pipeline, { label: '', probability: 50 }] })}><Plus size={14} /> Add stage</button>
          <div className="flex items-center gap-2 mt-3 text-[12px] text-neutral-500"><Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Won</Badge><Badge>Lost</Badge> always available</div>
        </div>
        <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600 h-4 w-4" checked={c.active} onChange={set('active')} /> Active (shown in the company switcher)</label>
      </div>
    </Drawer>
  );
}

/** Ten sample customers across the companies, to learn the CRM with. Loads once; removes in one click. */
function SampleData() {
  const toast = useToast();
  const { can } = useAuth();
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.get('/sample-data').then(setStatus).catch(() => setStatus(null));
  useEffect(() => { load(); }, []);
  if (!status) return null;
  const run = async (fn, msg) => {
    setBusy(true);
    try {
      await fn();
      toast(msg);
      await load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card p-4 mb-5 flex flex-wrap items-center gap-3">
      <span className="h-9 w-9 rounded-lg bg-violet-50 text-violet-700 grid place-items-center"><FlaskConical size={18} /></span>
      <div className="flex-1 min-w-[240px] text-[13.5px]">
        <div className="font-semibold">Sample customers</div>
        <div className="text-neutral-600">
          {status.loaded
            ? `${status.loaded} sample customers are loaded, tagged "sample". Each is at a different step: new lead, call booked, demo, pilot, won and after the sale.`
            : `Load ${status.customers} made-up customers across the companies, with their leads, deals and next tasks, to see how a customer moves through the CRM. Your real data is not touched.`}
        </div>
      </div>
      {!status.loaded && <button className="btn-primary" disabled={busy} onClick={() => run(() => api.post('/sample-data'), 'Sample customers loaded')}>Load sample customers</button>}
      {status.loaded > 0 && can('companies', 'delete') && <button className="btn-outline" disabled={busy} onClick={() => window.confirm('Remove every sample customer, lead, deal and task?') && run(() => api.del('/sample-data'), 'Sample data removed')}><Trash2 size={14} /> Remove sample data</button>}
    </div>
  );
}

export default function Companies() {
  const { can } = useAuth();
  const { reload: reloadSwitcher, setCurrent } = useCompany();
  const { data, loading, reload } = useFetch('/companies', { includeInactive: true });
  const [editing, setEditing] = useState(null);
  if (loading && !data) return <PageLoader />;
  const saved = () => { reload(); reloadSwitcher(); };
  return (
    <div>
      <PageHeader kicker="Admin" title="Companies" subtitle="The businesses in the group. Each has its own products & services, pipeline stages, campaigns and automations. Customers (accounts and contacts) are shared."
        actions={can('companies', 'create') && <button className="btn-primary" onClick={() => setEditing(BLANK)}><Plus size={16} /> Add company</button>} />
      <SampleData />
      <div className="grid md:grid-cols-2 gap-4">
        {data.data.map((c) => (
          <div key={c._id} className={`card overflow-hidden ${c.active ? '' : 'opacity-50'}`}>
            <div className="h-1.5" style={{ background: c.brandColor }} />
            <div className="p-5">
              <div className="flex items-start gap-3">
                <CompanyMark company={c} size={48} />
                <div className="flex-1 min-w-0">
                  <div className="text-lg font-semibold leading-tight">{c.name}</div>
                  {c.domain && <a href={c.website || `https://${c.domain}`} target="_blank" rel="noreferrer" className="text-[12.5px] text-neutral-500 hover:text-ink inline-flex items-center gap-1"><Globe size={12} />{c.domain}</a>}
                  {c.tagline && <div className="text-[13px] text-neutral-600 mt-1 italic">“{c.tagline}”</div>}
                </div>
                {can('companies', 'update') && <button className="btn-ghost btn-sm" onClick={() => setEditing(c)}><Pencil size={14} /></button>}
              </div>
              {c.description && <p className="text-[13px] text-neutral-600 mt-3">{c.description}</p>}
              <div className="mt-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">Pipeline</div>
                <div className="flex flex-wrap items-center gap-1">
                  {c.pipeline.map((s, i) => (
                    <span key={s.key} className="inline-flex items-center gap-1 text-[12px] rounded-md border border-neutral-200 px-2 py-0.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: stageColor(s.key, c.pipeline) }} />{s.label}<span className="text-neutral-400">{s.probability}%</span>{i < c.pipeline.length - 1 && <span className="text-neutral-300 ml-1">›</span>}
                    </span>
                  ))}
                </div>
              </div>
              {c.useCases?.length > 0 && <div className="flex flex-wrap gap-1 mt-3">{c.useCases.slice(0, 8).map((u) => <Badge key={u}>{u}</Badge>)}</div>}
              <div className="flex gap-2 mt-5">
                <button className="btn-outline btn-sm" onClick={() => { setCurrent(c._id); window.location.assign('/products'); }}><Package size={13} /> Products & services</button>
                <button className="btn-outline btn-sm" onClick={() => { setCurrent(c._id); window.location.assign('/deals'); }}><KanbanSquare size={13} /> Pipeline</button>
                <button className="btn-outline btn-sm" onClick={() => { setCurrent(c._id); window.location.assign('/leads'); }}><Users2 size={13} /> Leads</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {editing && <Editor value={editing} onClose={() => setEditing(null)} onSaved={saved} />}
    </div>
  );
}
