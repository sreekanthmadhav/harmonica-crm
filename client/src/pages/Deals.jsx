import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, LayoutGrid, List, CalendarDays, Cpu } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import ListPage from '../components/ListPage.jsx';
import { Avatar, Modal, PageHeader, PageLoader, FilterChips, OwnerCell, Badge } from '../components/ui.jsx';
import { dealFields } from '../lib/schemas.js';
import { STAGE_COLOR } from '../lib/constants.js';
import { inr, date, titleCase } from '../lib/format.js';

function DealCard({ d, onDragStart }) {
  const overdue = d.expectedCloseDate && new Date(d.expectedCloseDate) < new Date() && !['won', 'lost'].includes(d.stage);
  return (
    <Link to={`/deals/${d._id}`} draggable onDragStart={(e) => onDragStart(e, d)} className="block bg-white rounded-lg border border-neutral-200 p-3 hover:border-neutral-400 hover:shadow-card transition cursor-grab active:cursor-grabbing">
      <div className="text-[13px] font-medium leading-snug line-clamp-2">{d.name}</div>
      <div className="text-[12px] text-neutral-500 mt-0.5 truncate">{d.account?.name}</div>
      <div className="flex items-end justify-between mt-2.5">
        <div>
          <div className="text-[14px] font-semibold tabular-nums">{inr(d.firstYearValue, { compact: true })}</div>
          {d.mrr > 0 && <div className="text-[11px] text-brand-700 font-medium">+{inr(d.mrr, { compact: true })}/mo</div>}
        </div>
        <Avatar user={d.owner} size={24} />
      </div>
      <div className="flex items-center gap-2.5 mt-2 pt-2 border-t border-neutral-100 text-[11.5px] text-neutral-500">
        <span className={`inline-flex items-center gap-1 ${overdue ? 'text-brand-600 font-medium' : ''}`}><CalendarDays size={12} />{date(d.expectedCloseDate, { day: 'numeric', month: 'short' })}</span>
        {d.devices > 0 && <span className="inline-flex items-center gap-1"><Cpu size={12} />{d.devices}</span>}
        <span className="ml-auto">{d.probability}%</span>
      </div>
    </Link>
  );
}

function Board({ owner }) {
  const toast = useToast();
  const { data, loading, reload, setData } = useFetch('/deals/board', { owner });
  const [over, setOver] = useState(null);
  const [lost, setLost] = useState(null);
  const [reason, setReason] = useState('');

  if (loading && !data) return <PageLoader />;

  const onDragStart = (e, d) => e.dataTransfer.setData('text/plain', JSON.stringify({ id: d._id, from: d.stage }));
  const move = async (id, stage, lostReason) => {
    // optimistic update
    setData((b) => {
      const deal = b.columns.flatMap((c) => c.deals).find((x) => x._id === id);
      return { columns: b.columns.map((c) => ({ ...c, deals: c.key === stage ? [{ ...deal, stage }, ...c.deals.filter((x) => x._id !== id)] : c.deals.filter((x) => x._id !== id) })) };
    });
    try {
      await api.patch(`/deals/${id}/stage`, { stage, lostReason });
      toast(stage === 'won' ? 'Deal won! Subscriptions and onboarding task created.' : `Moved to ${titleCase(stage)}`);
    } catch (err) {
      toast(err.message, 'error');
    }
    reload();
  };
  const onDrop = (e, stage) => {
    e.preventDefault();
    setOver(null);
    const { id, from } = JSON.parse(e.dataTransfer.getData('text/plain'));
    if (from === stage) return;
    if (stage === 'lost') {
      setLost(id);
      setReason('');
      return;
    }
    move(id, stage);
  };

  return (
    <>
      <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-thin -mx-4 px-4 lg:mx-0 lg:px-0">
        {data.columns.map((c) => (
          <div key={c.key} onDragOver={(e) => { e.preventDefault(); setOver(c.key); }} onDragLeave={() => setOver(null)} onDrop={(e) => onDrop(e, c.key)}
            className={`w-[272px] shrink-0 rounded-xl flex flex-col max-h-[calc(100vh-220px)] transition ${over === c.key ? 'bg-brand-50 ring-2 ring-brand-200' : 'bg-neutral-100/80'}`}>
            <div className="px-3 pt-3 pb-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STAGE_COLOR[c.key] }} />
                <span className="text-[13px] font-semibold">{c.label}</span>
                <span className="text-[12px] text-neutral-500">{c.count}</span>
                <span className="ml-auto text-[11px] text-neutral-400">{c.probability}%</span>
              </div>
              <div className="text-[12px] text-neutral-600 mt-1 tabular-nums">{inr(c.value, { compact: true })}{c.mrr > 0 && <span className="text-neutral-400"> · {inr(c.mrr, { compact: true })}/mo</span>}</div>
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-2 scrollbar-thin min-h-[80px]">
              {c.deals.map((d) => <DealCard key={d._id} d={d} onDragStart={onDragStart} />)}
            </div>
          </div>
        ))}
      </div>
      <Modal open={Boolean(lost)} onClose={() => setLost(null)} title="Why was this deal lost?" footer={<><button className="btn-outline" onClick={() => setLost(null)}>Cancel</button><button className="btn-primary" disabled={!reason} onClick={() => { move(lost, 'lost', reason); setLost(null); }}>Mark lost</button></>}>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {['Price', 'Budget deferred', 'Chose another vendor', 'No decision', 'Technical fit', 'Went silent'].map((r) => <button key={r} onClick={() => setReason(r)} className={`chip ${reason === r ? 'bg-ink text-white border-ink' : 'bg-white border-neutral-200'}`}>{r}</button>)}
        </div>
        <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (helps marketing learn)" />
      </Modal>
    </>
  );
}

export default function Deals() {
  const { can, meta, session } = useAuth();
  const nav = useNavigate();
  const [view, setView] = useState('board');
  const [owner, setOwner] = useState('');
  const [create, setCreate] = useState(false);
  const toggle = (
    <div className="flex rounded-lg border border-neutral-300 bg-white p-0.5">
      <button className={`btn-sm btn ${view === 'board' ? 'bg-ink text-white' : 'text-neutral-600'}`} onClick={() => setView('board')}><LayoutGrid size={14} /> Board</button>
      <button className={`btn-sm btn ${view === 'list' ? 'bg-ink text-white' : 'text-neutral-600'}`} onClick={() => setView('list')}><List size={14} /> List</button>
    </div>
  );
  if (view === 'list') {
    return (
      <ListPage
        title="Pipeline"
        kicker="Sell"
        subtitle="Device + subscription deals, valued as first-year revenue"
        endpoint="/deals"
        resource="deals"
        createLabel="New deal"
        fields={dealFields}
        defaults={{ stage: 'discovery' }}
        linkTo={(r) => `/deals/${r._id}`}
        headerExtra={<div className="flex justify-end -mt-2 mb-3">{toggle}</div>}
        filters={[{ key: 'stage', label: 'Stage', options: (meta?.dealStages || []).map((s) => ({ value: s.key, label: s.label })) }]}
        columns={[
          { key: 'name', label: 'Deal', render: (r) => <div><div className="font-medium">{r.name}</div><div className="text-[12px] text-neutral-500">{r.account?.name}</div></div>, csv: (r) => r.name },
          { key: 'stage', label: 'Stage', render: (r) => <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: STAGE_COLOR[r.stage] }} />{titleCase(r.stage)}</span>, csv: (r) => r.stage },
          { key: 'oneTimeValue', label: 'Hardware & services', className: 'text-right', render: (r) => inr(r.oneTimeValue, { compact: true }), csv: (r) => r.oneTimeValue },
          { key: 'mrr', label: 'MRR', className: 'text-right', render: (r) => inr(r.mrr, { compact: true }), csv: (r) => r.mrr },
          { key: 'firstYearValue', label: 'First-year value', className: 'text-right font-semibold', render: (r) => inr(r.firstYearValue, { compact: true }), csv: (r) => r.firstYearValue },
          { key: 'probability', label: 'Prob.', className: 'text-right', render: (r) => `${r.probability}%`, csv: (r) => r.probability },
          { key: 'expectedCloseDate', label: 'Close', render: (r) => date(r.expectedCloseDate), csv: (r) => r.expectedCloseDate },
          { key: 'useCases', label: 'Use case', render: (r) => r.useCases?.[0] && <Badge>{r.useCases[0]}</Badge>, csv: (r) => r.useCases?.join('; ') },
          { key: 'owner', label: 'Owner', render: (r) => <OwnerCell user={r.owner} />, csv: (r) => r.owner?.name },
        ]}
      />
    );
  }
  return (
    <div>
      <PageHeader kicker="Sell" title="Pipeline" subtitle="Drag a deal to move it. Moving to Won creates its subscriptions and an onboarding task."
        actions={<>
          {session?.role?.scope !== 'own' && <FilterChips value={owner} onChange={setOwner} allLabel="All deals" options={[{ value: 'me', label: 'Mine' }]} />}
          {toggle}
          {can('deals', 'create') && <button className="btn-primary" onClick={() => setCreate(true)}><Plus size={16} /> New deal</button>}
        </>} />
      <Board owner={owner} />
      <RecordDrawer open={create} onClose={() => setCreate(false)} title="New deal" endpoint="/deals" fields={dealFields} defaults={{ stage: 'discovery' }} onSaved={(d) => nav(`/deals/${d._id}`)} />
    </div>
  );
}
