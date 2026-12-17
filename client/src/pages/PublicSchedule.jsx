import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CalendarClock, Check, AlertTriangle, Loader2 } from 'lucide-react';

/**
 * Public page the customer's substation in-charges open from a link
 * (/schedule/:site?k=...). No sign-in: the key in the link is checked by the API.
 */
const BASE = import.meta.env.VITE_API_URL || '/api';
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

async function call(path, opts = {}) {
  const res = await fetch(BASE + path, { ...opts, headers: { 'Content-Type': 'application/json' } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function Node({ node, value, onChange }) {
  const v = value || {};
  const set = (patch) => onChange({ ...v, ...patch });
  const done = v.date && v.time;
  return (
    <div className={`rounded-xl border bg-white overflow-hidden ${node.newCt ? 'border-brand-600' : 'border-neutral-300'}`}>
      <div className={`flex items-center justify-between px-3 py-1.5 text-white ${node.newCt ? 'bg-brand-600' : 'bg-ink'}`}>
        <span className="font-bold">{node.id}</span>
        <span className="text-[10px] tracking-[.14em] uppercase font-semibold flex items-center gap-1">
          {done && <Check size={12} />}{node.newCt ? 'New CT' : 'Existing CT'}
        </span>
      </div>
      <div className={`p-3 space-y-2.5 ${node.newCt ? 'bg-brand-50' : ''}`}>
        <div>
          <span className="text-[10px] font-semibold tracking-[.1em] uppercase text-neutral-500">Point name (edit if needed)</span>
          <input className="input mt-0.5 font-semibold" value={v.name ?? node.name} onChange={(e) => set({ name: e.target.value })} />
          <div className="text-[12px] text-neutral-500 mt-0.5">
            {v.name && v.name.trim() !== node.name ? <>On our drawing: {node.name}. </> : null}
            {node.sub || (node.newCt ? 'CTs to be installed' : '')}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[10px] font-semibold tracking-[.1em] uppercase text-neutral-500">Date</span>
            <input type="date" min={today()} className="input mt-0.5 px-2" value={v.date || ''} onChange={(e) => set({ date: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-[10px] font-semibold tracking-[.1em] uppercase text-neutral-500">Time</span>
            <input type="time" step="900" className="input mt-0.5 px-2" value={v.time || ''} onChange={(e) => set({ time: e.target.value })} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-[13px]">
          <input type="checkbox" className="h-4 w-4 accent-[#CC0000]" checked={!!v.shutdown} onChange={(e) => set({ shutdown: e.target.checked })} />
          Shutdown approval needed
        </label>
        <input className="input text-[13px]" placeholder="Note (optional): who must approve, access, etc." value={v.note || ''} onChange={(e) => set({ note: e.target.value })} />
      </div>
    </div>
  );
}

function Substation({ sub, index, slots, siteKey, k, onSaved }) {
  const initial = useMemo(() => Object.fromEntries(slots.filter((s) => s.substation === sub.key).map((s) => [s.meter, { ...s, name: s.name || undefined }])), [slots, sub.key]);
  const firstBy = Object.values(initial).find((s) => s.filledBy?.name)?.filledBy || {};
  const [vals, setVals] = useState(initial);
  const [by, setBy] = useState({ name: firstBy.name || '', designation: firstBy.designation || '', phone: firstBy.phone || '' });
  const [state, setState] = useState({ saving: false, saved: null, error: null, dirty: false });
  const nodes = sub.groups.flatMap((g) => g.nodes);
  const filled = nodes.filter((n) => vals[n.id]?.date && vals[n.id]?.time).length;

  const change = (id, v) => { setVals((s) => ({ ...s, [id]: v })); setState((s) => ({ ...s, dirty: true, saved: null })); };
  const save = async () => {
    const half = nodes.find((n) => !!vals[n.id]?.date !== !!vals[n.id]?.time);
    if (half) return setState((s) => ({ ...s, error: `${half.id} ${vals[half.id]?.name || half.name}: please give both a date and a time.` }));
    if (!by.name.trim()) return setState((s) => ({ ...s, error: 'Please write your name in "Filled by" so we know whom to call.' }));
    setState({ saving: true, saved: null, error: null, dirty: true });
    try {
      const body = { substation: sub.key, filledBy: by, slots: nodes.filter((n) => vals[n.id]).map((n) => ({ meter: n.id, name: (vals[n.id].name ?? '').trim(), date: vals[n.id].date || '', time: vals[n.id].time || '', shutdown: !!vals[n.id].shutdown, note: vals[n.id].note || '' })) };
      const r = await call(`/public/schedule/${siteKey}?k=${encodeURIComponent(k)}`, { method: 'POST', body: JSON.stringify(body) });
      onSaved(sub.key, r.slots);
      setState({ saving: false, saved: new Date(), error: null, dirty: false });
    } catch (e) {
      setState({ saving: false, saved: null, error: e.message, dirty: true });
    }
  };

  return (
    <section id={sub.key} className="card p-4 sm:p-5 scroll-mt-20">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2">
        <h2 className="text-xl font-bold">{index + 1}. {sub.name}</h2>
        <span className="text-[12px] text-neutral-500">{sub.spec} · <b className="text-ink">{filled} of {nodes.length}</b> scheduled</span>
      </div>
      {sub.groups.map((g) => (
        <div key={g.label} className="mt-4">
          <div className="text-[11px] font-semibold tracking-[.12em] uppercase text-neutral-500 border-b-[3px] border-ink/80 pb-1 mb-3">{g.label}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {g.nodes.map((n) => <Node key={n.id} node={n} value={vals[n.id]} onChange={(v) => change(n.id, v)} />)}
          </div>
        </div>
      ))}
      <div className="mt-5 rounded-xl bg-neutral-100 p-3 sm:p-4">
        <div className="text-[11px] font-semibold tracking-[.12em] uppercase text-neutral-500 mb-2">Filled by (substation in-charge)</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className="input" placeholder="Name" value={by.name} onChange={(e) => { setBy({ ...by, name: e.target.value }); setState((s) => ({ ...s, dirty: true })); }} />
          <input className="input" placeholder="Designation" value={by.designation} onChange={(e) => { setBy({ ...by, designation: e.target.value }); setState((s) => ({ ...s, dirty: true })); }} />
          <input className="input" placeholder="Phone" inputMode="tel" value={by.phone} onChange={(e) => { setBy({ ...by, phone: e.target.value }); setState((s) => ({ ...s, dirty: true })); }} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" onClick={save} disabled={state.saving}>
            {state.saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save {sub.name}
          </button>
          {state.saved && <span className="text-[13px] text-green-700 font-medium">Saved at {state.saved.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}. Harmonica can see it now.</span>}
          {!state.saved && state.dirty && !state.error && <span className="text-[13px] text-neutral-500">Not saved yet.</span>}
          {state.error && <span className="text-[13px] text-brand-700 flex items-center gap-1"><AlertTriangle size={14} />{state.error}</span>}
        </div>
      </div>
    </section>
  );
}

export default function PublicSchedule() {
  const { site } = useParams();
  const [params] = useSearchParams();
  const k = params.get('k') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    call(`/public/schedule/${encodeURIComponent(site)}?k=${encodeURIComponent(k)}`).then(setData).catch((e) => setError(e.message));
  }, [site, k]);

  const onSaved = (subKey, slots) => setData((d) => ({ ...d, slots: [...d.slots.filter((s) => s.substation !== subKey), ...slots] }));

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="bg-black text-white">
        <div className="max-w-6xl mx-auto px-4 pt-5 pb-6">
          <div className="flex items-center gap-2 text-[13px] font-semibold tracking-[.2em] uppercase"><span className="text-brand-500">|||</span> Harmonica Energy</div>
          <div className="inline-block mt-4 bg-brand-600 text-[11px] font-semibold tracking-[.14em] uppercase px-2 py-0.5 rounded">{data ? data.site.name : 'Site'} · meter installation schedule</div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-2 flex items-center gap-2"><CalendarClock className="shrink-0" /> When can we install each meter?</h1>
          <p className="text-neutral-300 mt-2 max-w-3xl text-[14px]">
            For each meter point (M), pick the date and time our team can reach the panel to install the Harmonica meter.
            Tick <b className="text-white">Shutdown approval needed</b> if the point needs a power cut or a sanction from a higher authority, and note who must approve it.
            Press <b className="text-white">Save</b> under your substation. You can come back to this link and change it any time.
          </p>
        </div>
        <div className="waves-bg h-6" />
      </header>
      {error && <div className="max-w-6xl mx-auto px-4 py-10"><div className="card p-6 text-brand-700 flex items-center gap-2"><AlertTriangle size={18} />{error}</div></div>}
      {!data && !error && <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-neutral-400" /></div>}
      {data && (
        <>
          <nav className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-neutral-200">
            <div className="max-w-6xl mx-auto px-4 py-2 flex gap-2 overflow-x-auto">
              {data.site.substations.map((s, i) => <a key={s.key} href={`#${s.key}`} className="chip whitespace-nowrap">{i + 1}. {s.name}</a>)}
            </div>
          </nav>
          <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
            {data.site.substations.map((s, i) => <Substation key={s.key} sub={s} index={i} slots={data.slots} siteKey={site} k={k} onSaved={onSaved} />)}
            <p className="text-center text-[12px] text-neutral-400 pb-6">Harmonica Energy · Kabani Tech</p>
          </main>
        </>
      )}
    </div>
  );
}
