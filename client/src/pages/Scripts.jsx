import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, FileText } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { Badge, PageHeader, Empty, Spinner, FilterChips } from '../components/ui.jsx';
import { CompanyMark } from '../components/CompanySwitcher.jsx';
import { PURPOSE_LABELS, StatusPill, VersionPill, ScriptEditor, ScriptHistory } from '../components/CallScripts.jsx';

export default function Scripts() {
  const { can } = useAuth();
  const { company, current, personaName } = useCompany();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [purpose, setPurpose] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(null);
  const [creating, setCreating] = useState(false);
  const load = useCallback(() => api.get('/scripts', { q, purpose, status }).then((r) => setRows(r.data)).catch(() => setRows([])), [q, purpose, status]);
  useEffect(() => { load(); }, [load, current]);

  // One group per company; each card names its product variants.
  const groups = new Map();
  for (const s of rows || []) {
    const key = String(s.firm?._id || '');
    if (!groups.has(key)) groups.set(key, { firm: s.firm, items: [] });
    groups.get(key).items.push(s);
  }

  return (
    <div>
      <PageHeader kicker="Sell" title="Call scripts" subtitle="What to say on each call, for each product variant. Every change is kept as a version: minor for wording, major for a new approach."
        actions={can('scripts', 'create') && <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={15} /> New script</button>} />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative">
          <Search size={15} className="absolute left-2.5 top-2.5 text-neutral-400" />
          <input className="input pl-8 w-64" placeholder="Search scripts or products" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-44" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
          <option value="">Any call type</option>
          {Object.entries(PURPOSE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <FilterChips value={status} onChange={setStatus} allLabel="All" options={[{ value: 'live', label: 'Live' }, { value: 'draft', label: 'Draft' }, { value: 'retired', label: 'Retired' }]} />
      </div>

      {!rows ? <div className="py-16 grid place-items-center"><Spinner /></div> : !rows.length ? (
        <Empty icon={FileText} title="No call scripts yet" hint="Add the first script for a product variant." />
      ) : (
        <div className="space-y-5">
          {[...groups.values()].map((g) => (
            <div key={String(g.firm?._id)}>
              {!company && g.firm && <div className="flex items-center gap-2 mb-2 text-[13.5px] font-semibold text-neutral-700"><CompanyMark company={g.firm} size={20} />{g.firm.name}</div>}
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                {g.items.map((s) => (
                  <button key={s._id} onClick={() => setOpen(s)} className="card p-4 text-left hover:shadow-md transition flex flex-col">
                    <div className="flex items-start gap-2">
                      <div className="font-semibold text-[14.5px] leading-5 flex-1">{s.title}</div>
                      <VersionPill s={s} />
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      <Badge>{PURPOSE_LABELS[s.purpose] || s.purpose}</Badge>
                      <StatusPill status={s.status} />
                      {s.draft && <Badge className="bg-amber-50 text-amber-800 border-amber-200">Draft v{s.draft.version} waiting</Badge>}
                    </div>
                    <div className="text-[12px] text-sky-800 mt-2">{s.products?.length ? s.products.map((p) => p.name).join(' · ') : 'All products'}</div>
                    {s.summary && <p className="text-[12.5px] text-neutral-600 mt-2 line-clamp-2">{s.summary}</p>}
                    <div className="mt-auto pt-2 text-[11.5px] text-neutral-500">
                      {s.personas?.length ? s.personas.map((k) => personaName(s.firm, k)).join(', ') : 'Every persona'} · {s.versionCount} version{s.versionCount === 1 ? '' : 's'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {open && <ScriptHistory script={open} onClose={() => setOpen(null)} onChanged={load} />}
      {creating && <ScriptEditor base={null} firmId={company?._id} onClose={() => setCreating(false)} onSaved={load} />}
    </div>
  );
}
