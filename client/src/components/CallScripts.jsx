import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Send, Archive, History, Pencil, Phone, ChevronDown, ChevronUp, MessageSquareWarning } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { useToast } from './Toast.jsx';
import { Badge, Drawer, Field, Empty, Spinner } from './ui.jsx';

export const PURPOSE_LABELS = {
  first_call: 'First call', follow_up: 'Follow-up', demo: 'Demo', closing: 'Closing', onboarding: 'After the sale',
  renewal: 'Renewal', win_back: 'Win back', other: 'Other',
};
export const STATUS_STYLES = {
  live: ['Live', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
  draft: ['Draft', 'bg-amber-50 text-amber-800 border-amber-200'],
  retired: ['Retired', 'bg-neutral-100 text-neutral-500 border-neutral-200'],
};
export const StatusPill = ({ status }) => {
  const [label, cls] = STATUS_STYLES[status] || [status, ''];
  return <Badge className={cls}>{label}</Badge>;
};
export const VersionPill = ({ s }) => <span className="font-mono text-[11.5px] rounded border border-neutral-300 px-1.5 py-px text-neutral-700">v{s.version || `${s.major}.${s.minor}`}</span>;

const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** The script itself, laid out to be read aloud on a call. */
/** Which part of the call a section is, from its heading. Opening and Find out are what a caller must not miss. */
export function sectionKind(heading = '') {
  const h = heading.toLowerCase();
  if (/open|intro|greet/.test(h)) return 'opening';
  if (/find out|discover|ask|question|qualif/.test(h)) return 'find_out';
  return 'other';
}

function ScriptSection({ x }) {
  const kind = sectionKind(x.heading);
  if (kind === 'opening') {
    return (
      <div className="rounded-xl border-2 border-blue-200 bg-blue-50 p-4">
        <div className="text-[11.5px] font-bold uppercase tracking-wide text-blue-700 mb-1">① {x.heading} · say this first</div>
        <div className="text-[17px] leading-8 text-neutral-900 font-medium whitespace-pre-line">{x.body}</div>
      </div>
    );
  }
  if (kind === 'find_out') {
    const lines = String(x.body || '').split(/\n+/).map((l) => l.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
    return (
      <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-4">
        <div className="text-[11.5px] font-bold uppercase tracking-wide text-amber-800 mb-1.5">② {x.heading} · ask and note the answers</div>
        {lines.length > 1 ? (
          <ol className="space-y-1.5">
            {lines.map((l, i) => (
              <li key={i} className="flex gap-2 text-[15.5px] leading-7 text-neutral-900">
                <span className="mt-1.5 h-5 w-5 shrink-0 rounded-full bg-amber-200 text-amber-900 text-[11px] font-bold grid place-items-center">{i + 1}</span>{l}
              </li>
            ))}
          </ol>
        ) : <div className="text-[15.5px] leading-7 text-neutral-900 whitespace-pre-line">{x.body}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="text-[11.5px] font-semibold uppercase tracking-wide text-brand-700 mb-1">{x.heading}</div>
      <div className="text-[15px] leading-7 text-neutral-900 whitespace-pre-line">{x.body}</div>
    </div>
  );
}

export function ScriptView({ s, personaName }) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-neutral-500 mb-3">
        <Badge>{PURPOSE_LABELS[s.purpose] || s.purpose}</Badge>
        {(s.products || []).length ? s.products.map((p) => <Badge key={p._id || p} className="bg-sky-50 text-sky-800 border-sky-200">{p.name || p}</Badge>) : <Badge>All products</Badge>}
        {(s.personas || []).map((k) => <Badge key={k} className="bg-violet-50 text-violet-800 border-violet-200">{personaName ? personaName(s.firm, k) : k}</Badge>)}
      </div>
      {s.summary && <p className="text-[13.5px] text-neutral-600 mb-4">{s.summary}</p>}
      <div className="space-y-4">
        {(s.sections || []).map((x, i) => <ScriptSection key={i} x={x} />)}
      </div>
      {s.objections?.length > 0 && (
        <div className="mt-5 rounded-xl border border-neutral-200">
          <button className="w-full flex items-center justify-between px-4 py-2.5 text-[13px] font-semibold" onClick={() => setOpen(!open)}>
            <span className="flex items-center gap-2"><MessageSquareWarning size={15} className="text-amber-600" />If they say… ({s.objections.length})</span>
            {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {open && (
            <div className="border-t border-neutral-200 divide-y divide-neutral-100">
              {s.objections.map((o, i) => (
                <div key={i} className="px-4 py-2.5 text-[14px]">
                  <div className="font-medium text-neutral-800">“{o.objection}”</div>
                  <div className="text-neutral-700 mt-0.5">{o.answer}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="mt-4 text-[11.5px] text-neutral-400">
        Version {s.version || `${s.major}.${s.minor}`}{s.publishedAt ? `, live since ${fmt(s.publishedAt)}` : ''}{s.publishedBy?.name ? ` (${s.publishedBy.name})` : ''}{s.changeNote ? `. What changed: ${s.changeNote}` : ''}
      </div>
    </div>
  );
}

/** "Call script" button on a lead or a deal: the live scripts that fit, best match first. */
export function CallScriptButton({ lead, deal, className = 'btn-outline' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}><Phone size={15} /> Call script</button>
      {open && <ScriptReader lead={lead} deal={deal} onClose={() => setOpen(false)} />}
    </>
  );
}

function ScriptReader({ lead, deal, onClose }) {
  const { personaName } = useCompany();
  const [data, setData] = useState(null);
  const [pick, setPick] = useState(0);
  useEffect(() => {
    api.get('/scripts/suggest', lead ? { lead } : { deal }).then((r) => setData(r.data)).catch(() => setData([]));
  }, [lead, deal]);
  const s = data?.[pick];
  return (
    <Drawer open onClose={onClose} title="Call script" subtitle="Best match for this customer first. Read it aloud, then log the call." width="max-w-2xl">
      {!data ? <div className="py-10 grid place-items-center"><Spinner /></div> : !data.length ? (
        <Empty title="No live script for this company yet" hint="Add one under Call scripts in the menu." />
      ) : (
        <>
          {data.length > 1 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {data.map((x, i) => (
                <button key={x._id} onClick={() => setPick(i)} className={`rounded-lg border px-2.5 py-1 text-[12.5px] ${i === pick ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 hover:border-neutral-300'}`}>
                  {x.title}
                </button>
              ))}
            </div>
          )}
          <div className="text-lg font-semibold mb-2 flex items-center gap-2">{s.title} <VersionPill s={s} /></div>
          <ScriptView s={s} personaName={personaName} />
        </>
      )}
    </Drawer>
  );
}

const blankSection = () => ({ heading: '', body: '' });
const DEFAULT_SECTIONS = ['Opening', 'Find out', 'Tell them', 'Next step'].map((heading) => ({ heading, body: '' }));

/**
 * Create a script, edit a draft, or save changes to a live script as a new minor or major version.
 * `base` is the version being edited (null for a new script).
 */
export function ScriptEditor({ base, firmId, onClose, onSaved }) {
  const toast = useToast();
  const { can } = useAuth();
  const { companies } = useCompany();
  const canPublish = can('scripts', 'publish');
  const isNew = !base;
  const isDraft = base?.status === 'draft';
  const firm = String(base?.firm?._id || base?.firm || firmId || '');
  const company = companies.find((c) => c._id === firm);
  const [s, setS] = useState(() => ({
    title: base?.title || '',
    purpose: base?.purpose || 'first_call',
    products: (base?.products || []).map((p) => p._id || p),
    personas: base?.personas || [],
    summary: base?.summary || '',
    sections: base?.sections?.length ? base.sections.map((x) => ({ ...x })) : DEFAULT_SECTIONS.map((x) => ({ ...x })),
    objections: (base?.objections || []).map((x) => ({ ...x })),
    changeNote: isDraft ? base?.changeNote || '' : '',
  }));
  const [firmPick, setFirmPick] = useState(firm || companies[0]?._id);
  const [products, setProducts] = useState([]);
  const [busy, setBusy] = useState(false);
  const firmNow = firm || firmPick;
  const personas = (companies.find((c) => c._id === firmNow)?.profile?.personas) || [];
  useEffect(() => {
    api.get('/products', { limit: 500 }).then((r) => setProducts(r.data.filter((p) => String(p.firm?._id || p.firm) === String(firmNow) && p.active !== false))).catch(() => setProducts([]));
  }, [firmNow]);

  const set = (patch) => setS((x) => ({ ...x, ...patch }));
  const toggle = (k, v) => set({ [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] });
  const setRow = (k, i, patch) => set({ [k]: s[k].map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const move = (k, i, d) => {
    const a = [...s[k]];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    set({ [k]: a });
  };
  const next = (bump) => {
    const M = base?.topMajor ?? base?.major ?? 1;
    const m = base?.topMinor ?? base?.minor ?? 0;
    return bump === 'major' ? `${M + 1}.0` : `${M}.${m + 1}`;
  };

  const save = async (mode) => {
    if (!s.title.trim()) return toast('Give the script a title', 'error');
    setBusy(true);
    try {
      let out;
      if (isNew) out = await api.post('/scripts', { ...s, firm: firmNow, publish: mode === 'publish' });
      else if (isDraft && (mode === 'draft' || mode === 'publish')) {
        out = await api.patch(`/scripts/${base._id}`, s);
        if (mode === 'publish') out = await api.post(`/scripts/${base._id}/publish`);
      } else out = await api.post(`/scripts/${base._id}/versions`, { ...s, bump: mode.startsWith('major') ? 'major' : 'minor', publish: mode.endsWith('publish') });
      toast(out.status === 'live' ? `Version ${out.version} is live` : `Saved as draft version ${out.version}`);
      onSaved?.(out);
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const footer = (
    <>
      <button className="btn-outline" onClick={onClose}>Cancel</button>
      {(isNew || isDraft) ? (
        <>
          <button className="btn-outline" disabled={busy} onClick={() => save('draft')}>Save draft</button>
          {canPublish && <button className="btn-primary" disabled={busy} onClick={() => save('publish')}><Send size={14} /> Save and make live</button>}
        </>
      ) : (
        <>
          <button className="btn-outline" disabled={busy} onClick={() => save(canPublish ? 'minor-publish' : 'minor')} title="Wording changes">Save as minor version (v{next('minor')})</button>
          <button className={canPublish ? 'btn-primary' : 'btn-outline'} disabled={busy} onClick={() => save(canPublish ? 'major-publish' : 'major')} title="A new approach">Save as major version (v{next('major')})</button>
        </>
      )}
    </>
  );

  return (
    <Drawer open onClose={onClose} width="max-w-3xl" footer={footer}
      title={isNew ? 'New call script' : isDraft ? `Edit draft v${base.version}` : `Change "${base.title}"`}
      subtitle={isNew ? 'Starts as version 1.0.' : isDraft ? 'Drafts are edited in place until they go live.' : `Live versions are kept as they were. Minor version = wording changes, major version = a new approach.${canPublish ? ' The new version goes live straight away.' : ' Your version is saved as a draft for a manager to make live.'}`}>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Title" className="col-span-2"><input className="input" value={s.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. MSME payroll: first call" /></Field>
        {isNew && companies.length > 1 && !firmId && (
          <Field label="Company">
            <select className="input" value={firmPick} onChange={(e) => { setFirmPick(e.target.value); set({ products: [], personas: [] }); }}>
              {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="When to use it">
          <select className="input" value={s.purpose} onChange={(e) => set({ purpose: e.target.value })}>
            {Object.entries(PURPOSE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label={`Product variants${company ? ` (${company.shortName || company.name})` : ''}`} className="col-span-2" hint="None ticked = every product of the company">
          <div className="flex flex-wrap gap-1.5">
            {products.map((p) => (
              <button type="button" key={p._id} onClick={() => toggle('products', p._id)} className={`rounded-lg border px-2 py-1 text-[12.5px] ${s.products.includes(p._id) ? 'border-sky-600 bg-sky-50 text-sky-900' : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'}`}>{p.name}</button>
            ))}
            {!products.length && <span className="text-[12.5px] text-neutral-400">No products for this company yet</span>}
          </div>
        </Field>
        <Field label="Customer personas" className="col-span-2" hint="None ticked = every persona">
          <div className="flex flex-wrap gap-1.5">
            {personas.map((p) => (
              <button type="button" key={p.key} onClick={() => toggle('personas', p.key)} className={`rounded-lg border px-2 py-1 text-[12.5px] ${s.personas.includes(p.key) ? 'border-violet-600 bg-violet-50 text-violet-900' : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'}`}>{p.name}</button>
            ))}
          </div>
        </Field>
        <Field label="Goal of the call" className="col-span-2"><textarea className="input" rows={2} value={s.summary} onChange={(e) => set({ summary: e.target.value })} /></Field>
      </div>

      <div className="kicker mt-6 mb-2">What to say, in order</div>
      <div className="space-y-3">
        {s.sections.map((x, i) => (
          <div key={i} className="rounded-xl border border-neutral-200 p-3">
            <div className="flex gap-2 mb-2">
              <input className="input flex-1" placeholder="Heading. Opening and Find out are highlighted for the caller" value={x.heading} onChange={(e) => setRow('sections', i, { heading: e.target.value })} />
              <button className="btn-ghost h-9 px-2" title="Move up" onClick={() => move('sections', i, -1)}><ChevronUp size={15} /></button>
              <button className="btn-ghost h-9 px-2" title="Move down" onClick={() => move('sections', i, 1)}><ChevronDown size={15} /></button>
              <button className="btn-ghost h-9 px-2" title="Remove" onClick={() => set({ sections: s.sections.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
            </div>
            <textarea className="input" rows={5} value={x.body} onChange={(e) => setRow('sections', i, { body: e.target.value })} placeholder="Write it the way the caller should say it. Use [Name] for blanks." />
          </div>
        ))}
      </div>
      <button className="btn-outline btn-sm mt-2" onClick={() => set({ sections: [...s.sections, blankSection()] })}><Plus size={14} /> Add part</button>

      <div className="kicker mt-6 mb-2">If they say… (objections and answers)</div>
      <div className="space-y-2">
        {s.objections.map((o, i) => (
          <div key={i} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
            <input className="input" placeholder="What they say" value={o.objection} onChange={(e) => setRow('objections', i, { objection: e.target.value })} />
            <input className="input" placeholder="What we answer" value={o.answer} onChange={(e) => setRow('objections', i, { answer: e.target.value })} />
            <button className="btn-ghost h-9 px-2" title="Remove" onClick={() => set({ objections: s.objections.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
      <button className="btn-outline btn-sm mt-2" onClick={() => set({ objections: [...s.objections, { objection: '', answer: '' }] })}><Plus size={14} /> Add objection</button>

      {!isNew && <Field label="What changed in this version" className="mt-6"><input className="input" value={s.changeNote} onChange={(e) => set({ changeNote: e.target.value })} placeholder="e.g. Shorter opening; added the device price question" /></Field>}
    </Drawer>
  );
}

/** Every version of one script, with the actions each version allows. */
export function ScriptHistory({ script, onClose, onChanged }) {
  const toast = useToast();
  const { can } = useAuth();
  const { personaName } = useCompany();
  const [versions, setVersions] = useState(null);
  const [view, setView] = useState(null);
  const [editing, setEditing] = useState(null);
  const load = () => api.get(`/scripts/${script._id}/versions`).then((r) => { setVersions(r.data); setView((v) => r.data.find((x) => x._id === v?._id) || r.data.find((x) => x.status === 'live') || r.data[0]); });
  useEffect(() => { load(); }, [script._id]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = useMemo(() => versions?.[0], [versions]);
  const act = async (fn, msg) => {
    try {
      await fn();
      toast(msg);
      await load();
      onChanged?.();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <Drawer open onClose={onClose} title={script.title} subtitle="All versions. Only one version is live at a time." width="max-w-4xl">
      {!versions ? <div className="py-10 grid place-items-center"><Spinner /></div> : (
        <div className="grid md:grid-cols-[220px_1fr] gap-5">
          <div className="space-y-1.5">
            <div className="kicker mb-1 flex items-center gap-1"><History size={12} /> Versions</div>
            {versions.map((v) => (
              <button key={v._id} onClick={() => setView(v)} className={`w-full text-left rounded-lg border px-3 py-2 ${view?._id === v._id ? 'border-neutral-900 bg-white shadow-sm' : 'border-neutral-200 hover:border-neutral-300'}`}>
                <div className="flex items-center justify-between gap-2"><VersionPill s={v} /><StatusPill status={v.status} /></div>
                <div className="text-[11.5px] text-neutral-500 mt-1">{fmt(v.createdAt)}{v.createdBy?.name ? `, ${v.createdBy.name}` : ''}</div>
                {v.changeNote && <div className="text-[12px] text-neutral-600 mt-0.5 line-clamp-2">{v.changeNote}</div>}
              </button>
            ))}
          </div>
          {view && (
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="text-lg font-semibold mr-auto flex items-center gap-2">{view.title} <VersionPill s={view} /></div>
                {can('scripts', 'create') && <button className="btn-outline btn-sm" onClick={() => setEditing({ ...view, topMajor: top.major, topMinor: top.minor })}><Pencil size={14} /> {view.status === 'draft' ? 'Edit draft' : 'Change (new version)'}</button>}
                {view.status !== 'live' && can('scripts', 'publish') && <button className="btn-primary btn-sm" onClick={() => act(() => api.post(`/scripts/${view._id}/publish`), `Version ${view.version} is live`)}><Send size={14} /> Make live</button>}
                {view.status === 'live' && can('scripts', 'publish') && <button className="btn-outline btn-sm" onClick={() => act(() => api.post(`/scripts/${view._id}/retire`), 'Script retired')}><Archive size={14} /> Retire</button>}
                {view.status === 'draft' && <button className="btn-ghost btn-sm" onClick={() => act(() => api.del(`/scripts/${view._id}`), 'Draft deleted')}><Trash2 size={14} /></button>}
              </div>
              <ScriptView s={view} personaName={personaName} />
            </div>
          )}
        </div>
      )}
      {editing && <ScriptEditor base={editing} onClose={() => setEditing(null)} onSaved={(out) => { if (out?._id) setView(out); load(); onChanged?.(); }} />}
    </Drawer>
  );
}
