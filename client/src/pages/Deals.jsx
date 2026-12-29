import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, LayoutGrid, List, CalendarDays, Cpu, CheckSquare, Inbox, ArrowRight, RotateCcw } from 'lucide-react';
import { HEALTH, dealHealth, checklistProgress } from '../lib/dealHealth.js';
import { LEAD_STATUS_LABEL } from '../lib/constants.js';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import ListPage from '../components/ListPage.jsx';
import { Avatar, Modal, PageHeader, PageLoader, FilterChips, OwnerCell, Badge } from '../components/ui.jsx';
import { dealFields } from '../lib/schemas.js';
import { stageColor } from '../lib/constants.js';
import { useCompany } from '../context/CompanyContext.jsx';
import { CompanyMark, CompanyTag } from '../components/CompanySwitcher.jsx';
import { inr, date, titleCase } from '../lib/format.js';

function DealCard({ d, onDragStart, stages }) {
  const overdue = d.expectedCloseDate && new Date(d.expectedCloseDate) < new Date() && !['won', 'lost'].includes(d.stage);
  const health = dealHealth(d, stages);
  const stage = stages.find((s) => s.key === d.stage);
  const p = checklistProgress(d, stage);
  return (
    <Link to={`/deals/${d._id}`} draggable onDragStart={(e) => onDragStart(e, d)} title={HEALTH[health].label}
      className="block bg-white rounded-lg border border-neutral-200 border-l-4 p-3 hover:border-neutral-400 hover:shadow-card transition cursor-grab active:cursor-grabbing" style={{ borderLeftColor: HEALTH[health].color }}>
      <div className="text-[13px] font-medium leading-snug line-clamp-2">{d.name}</div>
      <div className="text-[12px] text-neutral-500 mt-0.5 truncate">{d.account?.name}</div>
      {cardHint(d) && <div className="mt-1.5 text-[11.5px] text-neutral-600 truncate"><span className="rounded bg-neutral-100 px-1.5 py-0.5">{cardHint(d)}</span></div>}
      <div className="flex items-end justify-between mt-2.5">
        <div>
          <div className="text-[14px] font-semibold tabular-nums">{inr(d.firstYearValue, { compact: true })}</div>
          {d.mrr > 0 && <div className="text-[11px] text-brand-700 font-medium">+{inr(d.mrr, { compact: true })}/mo</div>}
        </div>
        <Avatar user={d.owner} size={24} />
      </div>
      <div className="flex items-center gap-2.5 mt-2 pt-2 border-t border-neutral-100 text-[11.5px] text-neutral-500">
        <span className={`inline-flex items-center gap-1 whitespace-nowrap ${overdue ? 'text-brand-600 font-medium' : ''}`}><CalendarDays size={12} />{date(d.expectedCloseDate, { day: 'numeric', month: 'short' })}</span>
        {d.devices > 0 && <span className="inline-flex items-center gap-1"><Cpu size={12} />{d.devices}</span>}
        {p.total > 0 && <span className="inline-flex items-center gap-1" title="Stage checklist"><CheckSquare size={12} />{p.done}/{p.total}</span>}
        <span className={`ml-auto ${health === 'late' ? 'text-red-600 font-medium' : ''}`}>{health === 'late' ? (d.nextStepAt ? 'Overdue' : 'No next step') : `${d.probability}%`}</span>
      </div>
    </Link>
  );
}

/** Every open lead, left of Discovery, so nothing that arrived is out of sight. Start deal moves it on. */
function LeadsLane({ leads, onStarted }) {
  const toast = useToast();
  const { can } = useAuth();
  const start = async (e, l) => {
    e.preventDefault();
    try {
      await api.post(`/leads/${l._id}/convert`, {});
      toast(`Deal started for ${l.company || l.firstName}`);
      onStarted();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <div className="w-[240px] shrink-0 rounded-xl flex flex-col max-h-[calc(100vh-220px)] bg-white border border-dashed border-neutral-300">
      <div className="px-3 pt-3 pb-2">
        <div className="flex items-center gap-2"><Inbox size={14} className="text-neutral-500" /><span className="text-[13px] font-semibold">New leads</span><span className="text-[12px] text-neutral-500">{leads.length}</span></div>
        <div className="text-[11.5px] text-neutral-500 mt-1">Not on the pipeline yet. Start a deal when they are worth pursuing.</div>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-2 scrollbar-thin">
        {leads.map((l) => {
          const late = !l.nextFollowUpAt || new Date(l.nextFollowUpAt) < new Date();
          return (
            <Link key={l._id} to={`/leads/${l._id}`} className="block rounded-lg border border-neutral-200 border-l-4 p-2.5 hover:border-neutral-400" style={{ borderLeftColor: late ? HEALTH.late.color : HEALTH.current.color }}>
              <div className="text-[13px] font-medium truncate flex items-center gap-1">{l.returning && <RotateCcw size={12} className="text-brand-600" />}{l.company || `${l.firstName} ${l.lastName || ''}`}</div>
              <div className="text-[11.5px] text-neutral-500 truncate">{l.company ? `${l.firstName} ${l.lastName || ''}` : 'Individual'}{l.useCases?.[0] ? ` · ${l.useCases[0]}` : ''}</div>
              <div className="flex items-center justify-between mt-1.5 text-[11px]">
                <span className="rounded bg-neutral-100 px-1.5 py-0.5">{LEAD_STATUS_LABEL[l.status]}</span>
                {can('leads', 'convert') && <button onClick={(e) => start(e, l)} className="inline-flex items-center gap-0.5 text-blue-700 font-medium hover:underline">Start deal <ArrowRight size={11} /></button>}
              </div>
            </Link>
          );
        })}
        {!leads.length && <div className="text-[12px] text-neutral-400 px-1 py-3">No open leads.</div>}
      </div>
    </div>
  );
}

/** One line that matters most for each kind of business, from the deal's own fields. */
function cardHint(d) {
  const x = d.details || {};
  if (x.eventDate) return `Event ${date(x.eventDate, { day: 'numeric', month: 'short' })}${x.ticketsSold != null ? ` · ${x.ticketsSold}${x.capacity ? `/${x.capacity}` : ''} sold` : ''}`;
  if (x.track) return `${x.track.split(' (')[0]}${x.employees ? ` · ${x.employees} staff` : ''}`;
  if (x.phase) return `${x.phase}${x.milestones ? ` · ${x.milestones} milestones` : ''}`;
  return '';
}

function PickCompany() {
  const { companies, setCurrent } = useCompany();
  return (
    <div className="card p-8 text-center">
      <div className="font-semibold">Each company has its own pipeline stages</div>
      <div className="text-sm text-neutral-500 mt-1">Pick a company to open its board, or use the List view to see every company's deals together.</div>
      <div className="flex flex-wrap justify-center gap-3 mt-6">
        {companies.map((c) => (
          <button key={c._id} onClick={() => setCurrent(c._id)} className="flex items-center gap-2.5 rounded-xl border border-neutral-200 px-4 py-3 hover:border-neutral-400 hover:shadow-card"><CompanyMark company={c} size={30} /><span className="font-medium">{c.name}</span></button>
        ))}
      </div>
    </div>
  );
}

function Board({ owner }) {
  const toast = useToast();
  const { data, loading, reload, setData } = useFetch('/deals/board', { owner });
  const [over, setOver] = useState(null);
  const [lost, setLost] = useState(null);
  const [reason, setReason] = useState('');

  if (loading && !data) return <PageLoader />;
  if (data?.needsCompany) return <PickCompany />;
  const stages = data.columns;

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
        <LeadsLane leads={data.leads || []} onStarted={reload} />
        {data.columns.map((c) => (
          <div key={c.key} onDragOver={(e) => { e.preventDefault(); setOver(c.key); }} onDragLeave={() => setOver(null)} onDrop={(e) => onDrop(e, c.key)}
            className={`w-[272px] shrink-0 rounded-xl flex flex-col max-h-[calc(100vh-220px)] transition ${over === c.key ? 'bg-brand-50 ring-2 ring-brand-200' : 'bg-neutral-100/80'}`}>
            <div className="px-3 pt-3 pb-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: stageColor(c.key, stages) }} />
                <span className="text-[13px] font-semibold">{c.label}</span>
                <span className="text-[12px] text-neutral-500">{c.count}</span>
                <span className="ml-auto text-[11px] text-neutral-400">{c.probability}%</span>
              </div>
              <div className="text-[12px] text-neutral-600 mt-1 tabular-nums">{inr(c.value, { compact: true })}{c.mrr > 0 && <span className="text-neutral-400"> · {inr(c.mrr, { compact: true })}/mo</span>}</div>
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-2 scrollbar-thin min-h-[80px]">
              {c.deals.map((d) => <DealCard key={d._id} d={d} onDragStart={onDragStart} stages={stages} />)}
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
  const { can, session } = useAuth();
  const { stages, isAll, company } = useCompany();
  const nav = useNavigate();
  const [view, setView] = useState(isAll ? 'list' : 'board');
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
        subtitle="Deals valued as one-time + recurring (first-year) revenue"
        endpoint="/deals"
        resource="deals"
        createLabel="New deal"
        fields={dealFields}
        defaults={{ stage: stages[0]?.key }}
        linkTo={(r) => `/deals/${r._id}`}
        headerExtra={<div className="flex justify-end -mt-2 mb-3">{toggle}</div>}
        filters={isAll ? [] : [{ key: 'stage', label: 'Stage', options: stages.map((s) => ({ value: s.key, label: s.label })) }]}
        columns={[
          { key: 'name', label: 'Deal', render: (r) => <div className="min-w-[240px]"><div className="font-medium">{r.name}</div><div className="text-[12px] text-neutral-500">{r.account?.name}</div></div>, csv: (r) => r.name },
          { key: 'stage', label: 'Stage', render: (r) => { const st = r.firm?.pipeline ? [...r.firm.pipeline] : stages; const label = st.find((s) => s.key === r.stage)?.label || titleCase(r.stage); return <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: stageColor(r.stage, st) }} />{label}</span>; }, csv: (r) => r.stage },
          { key: 'oneTimeValue', label: 'One-time', className: 'text-right', render: (r) => inr(r.oneTimeValue, { compact: true }), csv: (r) => r.oneTimeValue },
          { key: 'mrr', label: 'MRR', className: 'text-right', render: (r) => inr(r.mrr, { compact: true }), csv: (r) => r.mrr },
          { key: 'firstYearValue', label: 'First year', className: 'text-right font-semibold whitespace-nowrap', render: (r) => inr(r.firstYearValue, { compact: true }), csv: (r) => r.firstYearValue },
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
      <PageHeader kicker="Sell" title={company ? `${company.shortName || company.name}: ${company.terms?.deals || 'pipeline'}` : 'Pipeline'} subtitle={`Drag a card to move it. Won starts the after-sale track${company?.delivery?.length ? ` (${company.delivery.map((d) => d.label.split(':')[0]).slice(0, 3).join(', ')}…)` : ''}.`}
        actions={<>
          {session?.role?.scope !== 'own' && <FilterChips value={owner} onChange={setOwner} allLabel="All deals" options={[{ value: 'me', label: 'Mine' }]} />}
          {toggle}
          {can('deals', 'create') && <button className="btn-primary" onClick={() => setCreate(true)}><Plus size={16} /> New {(company?.terms?.deal || 'deal').toLowerCase()}</button>}
        </>} />
      <Board owner={owner} />
      <RecordDrawer open={create} onClose={() => setCreate(false)} title={`New ${(company?.terms?.deal || 'deal').toLowerCase()}`} endpoint="/deals" fields={dealFields} defaults={{ stage: stages[0]?.key }} onSaved={(d) => nav(`/deals/${d._id}`)} />
    </div>
  );
}
