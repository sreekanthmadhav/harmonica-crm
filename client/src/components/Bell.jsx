import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell as BellIcon, Forward, AlertTriangle, AlertOctagon, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client.js';
import { relative } from '../lib/format.js';

const KIND = {
  handoff: { icon: Forward, cls: 'text-indigo-600 bg-indigo-50' },
  handoff_late: { icon: AlertTriangle, cls: 'text-amber-700 bg-amber-50' },
  escalation: { icon: AlertOctagon, cls: 'text-red-700 bg-red-50' },
  handoff_done: { icon: CheckCircle2, cls: 'text-emerald-700 bg-emerald-50' },
};

/** The bell: calls handed to you, calls that are late, customers at risk. Checks every minute. */
export default function Bell() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ data: [], unread: 0 });
  const nav = useNavigate();
  const ref = useRef(null);
  const load = async () => {
    try {
      setState(await api.get('/notifications'));
    } catch {
      /* offline or signed out: try again next minute */
    }
  };
  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const go = async (n) => {
    setOpen(false);
    if (!n.readAt) await api.post(`/notifications/${n._id}/read`);
    load();
    if (n.link) nav(n.link);
  };
  const readAll = async () => {
    await api.post('/notifications/read-all');
    load();
  };
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative p-2 rounded-lg hover:bg-neutral-100" aria-label={`Alerts${state.unread ? `, ${state.unread} unread` : ''}`}>
        <BellIcon size={19} />
        {state.unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-600 text-white text-[10.5px] font-semibold grid place-items-center tabular-nums">{state.unread > 99 ? '99+' : state.unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-1.5 w-[360px] max-w-[92vw] card shadow-pop z-40">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-neutral-100">
            <div className="font-semibold text-sm">Alerts</div>
            {state.unread > 0 && <button className="text-[12px] text-neutral-500 hover:text-ink" onClick={readAll}>Mark all read</button>}
          </div>
          <div className="max-h-[420px] overflow-y-auto scrollbar-thin">
            {state.data.length ? state.data.map((n) => {
              const k = KIND[n.kind] || KIND.handoff;
              const Icon = k.icon;
              return (
                <button key={n._id} onClick={() => go(n)} className={`w-full text-left flex gap-3 px-4 py-3 border-b border-neutral-100 last:border-0 hover:bg-neutral-50 ${n.readAt ? 'opacity-60' : ''}`}>
                  <span className={`h-8 w-8 rounded-lg grid place-items-center shrink-0 ${k.cls}`}><Icon size={15} /></span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium leading-snug">{n.title}</span>
                    {n.body && <span className="block text-[12px] text-neutral-500 line-clamp-2 mt-0.5">{n.body.split('\n')[0]}</span>}
                    <span className="block text-[11.5px] text-neutral-400 mt-1">{relative(n.createdAt)}</span>
                  </span>
                  {!n.readAt && <span className="h-2 w-2 rounded-full bg-brand-600 mt-1.5 shrink-0" />}
                </button>
              );
            }) : <div className="px-4 py-8 text-center text-sm text-neutral-500">No alerts. Calls handed to you, and calls that are late, show up here.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
