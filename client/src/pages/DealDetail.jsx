import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Pencil, Trash2, Plus, X, Save, Trophy, XCircle, Check, AlertTriangle, Clock, CalendarClock } from 'lucide-react';
import LogCall from '../components/LogCall.jsx';
import Conversation from '../components/Conversation.jsx';
import { HEALTH, stageStates, nextStepLate } from '../lib/dealHealth.js';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import { CallScriptButton } from '../components/CallScripts.jsx';
import { Avatar, Badge, InfoRow, PageHeader, PageLoader, Section, Empty, Modal } from '../components/ui.jsx';
import Timeline from '../components/Timeline.jsx';
import { dealFields } from '../lib/schemas.js';
import { stageColor } from '../lib/constants.js';
import { stagesFor, useCompany } from '../context/CompanyContext.jsx';
import PersonaCard from '../components/PersonaCard.jsx';
import CompanyDetails from '../components/CompanyDetails.jsx';
import { PackageCheck } from 'lucide-react';
import { CompanyTag } from '../components/CompanySwitcher.jsx';
import { inr, date, titleCase, personName, dateTime } from '../lib/format.js';
import TeamOnRecord from '../components/TeamOnRecord.jsx';

const MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };

/**
 * The path from first call to won deal. Any stage can be chosen (stages can be skipped, e.g. Site
 * survey straight to Proposal sent). Colours: green done, amber items missing, blue current and on
 * track, red current with no or overdue next step, grey not yet or skipped.
 */
function StageStepper({ deal, stages, onMove, canEdit }) {
  const states = stageStates(deal, stages);
  return (
    <div className="card p-1.5 flex flex-wrap gap-1 mb-2">
      {states.map((s) => {
        const h = HEALTH[s.state];
        const strong = ['current', 'late'].includes(s.state);
        return (
          <button key={s.key} disabled={!canEdit} onClick={() => onMove(s.key)} title={`${h.label}${s.total ? ` · ${s.done}/${s.total} done` : ''}`}
            className={`flex-1 min-w-[110px] h-11 rounded-lg border text-[13px] font-medium flex flex-col items-center justify-center leading-tight transition ${h.bg} ${h.text} ${h.border} ${strong ? '' : 'hover:brightness-95'}`}>
            <span className="flex items-center gap-1">{s.state === 'done' && <Check size={13} />}{s.state === 'missed' && <AlertTriangle size={12} />}{s.state === 'late' && <Clock size={12} />}{s.label}</span>
            {s.total > 0 && s.state !== 'todo' && <span className={`text-[10.5px] font-normal ${strong ? 'opacity-80' : 'opacity-70'}`}>{s.state === 'skipped' ? 'skipped' : `${s.done}/${s.total} done`}</span>}
          </button>
        );
      })}
      <div className="flex gap-1 ml-auto">
        <button disabled={!canEdit} onClick={() => onMove('won')} className={`btn h-11 ${deal.stage === 'won' ? 'bg-emerald-600 text-white' : 'text-emerald-700 hover:bg-emerald-50'}`}><Trophy size={15} /> Won</button>
        <button disabled={!canEdit} onClick={() => onMove('lost')} className={`btn h-11 ${deal.stage === 'lost' ? 'bg-neutral-500 text-white' : 'text-neutral-500 hover:bg-neutral-100'}`}><XCircle size={15} /> Lost</button>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-3 text-[11.5px] text-neutral-500 mb-4 px-1">
      {['done', 'missed', 'current', 'late', 'skipped'].map((k) => (
        <span key={k} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: HEALTH[k].color }} />{HEALTH[k].label}</span>
      ))}
    </div>
  );
}

/** The current stage's checklist, plus any earlier stage with items still open. */
function StageChecklist({ deal, stages, canEdit, onSaved }) {
  const toast = useToast();
  const states = stageStates(deal, stages).filter((s) => s.total > 0 && (s.key === deal.stage || s.state === 'missed'));
  if (!states.length) return null;
  const toggle = async (stage, item, done) => {
    try {
      await api.patch(`/deals/${deal._id}/checks`, { stage, item, done });
      onSaved();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <Section title="Stage checklist">
      <div className="space-y-4">
        {states.map((s) => (
          <div key={s.key}>
            <div className="flex items-center gap-2 text-[12.5px] font-semibold mb-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: HEALTH[s.state].color }} />
              {s.label}{s.key !== deal.stage && <span className="font-normal text-amber-700">· left open</span>}
              <span className="ml-auto font-normal text-neutral-500">{s.done}/{s.total}</span>
            </div>
            {s.checklist.map((c) => {
              const tick = deal.checks?.[s.key]?.[c.key];
              return (
                <label key={c.key} className="flex items-start gap-2 text-[13px] py-0.5">
                  <input type="checkbox" className="accent-emerald-600 h-4 w-4 mt-0.5" disabled={!canEdit} checked={Boolean(tick)} onChange={() => toggle(s.key, c.key, !tick)} />
                  <span className={tick ? 'text-neutral-500' : ''}>{c.label}{tick?.at && <span className="text-[11px] text-neutral-400"> · {date(tick.at)}</span>}{c.auto && !tick && <span className="text-[11px] text-neutral-400"> · ticks itself</span>}</span>
                </label>
              );
            })}
          </div>
        ))}
      </div>
    </Section>
  );
}

function LineItems({ deal, onSaved, canEdit }) {
  const toast = useToast();
  const { data: products } = useFetch('/products', { active: true, limit: 500 });
  const [items, setItems] = useState(deal.items || []);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { setItems(deal.items || []); setDirty(false); }, [deal]);

  const update = (i, patch) => { setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x))); setDirty(true); };
  const add = (pid) => {
    const p = products.data.find((x) => x._id === pid);
    if (!p) return;
    setItems((xs) => [...xs, { product: p._id, name: p.name, type: p.type, quantity: 1, unitPrice: p.price, discountPct: 0, billingCycle: p.billingCycle }]);
    setDirty(true);
  };
  const save = async () => {
    try {
      await api.patch(`/deals/${deal._id}`, { items: items.map((x) => ({ ...x, product: x.product?._id || x.product })) });
      toast('Quote updated');
      onSaved();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const lineTotal = (x) => x.quantity * x.unitPrice * (1 - (x.discountPct || 0) / 100);
  const oneTime = items.filter((x) => x.billingCycle === 'one_time').reduce((a, x) => a + lineTotal(x), 0);
  const mrr = items.filter((x) => x.billingCycle !== 'one_time').reduce((a, x) => a + lineTotal(x) / MONTHS[x.billingCycle], 0);

  return (
    <Section title="Quote: products & services" action={dirty && <button className="btn-primary btn-sm" onClick={save}><Save size={14} /> Save quote</button>} bodyClass="px-5 pb-5 pt-3">
      <div className="overflow-x-auto -mx-5">
        <table className="w-full text-sm">
          <thead><tr><th className="th">Item</th><th className="th w-24 text-right">Qty</th><th className="th w-36 text-right">Unit ₹</th><th className="th w-20 text-right">Disc %</th><th className="th w-28">Billing</th><th className="th w-28 text-right">Total</th><th className="th w-8" /></tr></thead>
          <tbody>
            {items.map((x, i) => (
              <tr key={i}>
                <td className="td"><div className="font-medium">{x.name}</div><Badge className={x.type === 'subscription' ? 'bg-brand-50 text-brand-700 border-brand-100' : x.type === 'service' ? 'bg-amber-50 text-amber-700 border-amber-200' : undefined}>{x.type}</Badge></td>
                <td className="td text-right">{canEdit ? <input type="number" min={0} className="input !h-8 text-right" value={x.quantity} onChange={(e) => update(i, { quantity: Number(e.target.value) })} /> : x.quantity}</td>
                <td className="td text-right">{canEdit ? <input type="number" min={0} className="input !h-8 text-right" value={x.unitPrice} onChange={(e) => update(i, { unitPrice: Number(e.target.value) })} /> : inr(x.unitPrice)}</td>
                <td className="td text-right">{canEdit ? <input type="number" min={0} max={100} className="input !h-8 text-right" value={x.discountPct} onChange={(e) => update(i, { discountPct: Number(e.target.value) })} /> : x.discountPct}</td>
                <td className="td text-neutral-600">{titleCase(x.billingCycle)}</td>
                <td className="td text-right font-medium tabular-nums">{inr(lineTotal(x))}</td>
                <td className="td">{canEdit && <button className="p-1 hover:bg-neutral-100 rounded" onClick={() => { setItems((xs) => xs.filter((_, j) => j !== i)); setDirty(true); }}><X size={14} /></button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!items.length && <div className="text-sm text-neutral-400 py-4">No items yet. Add gateways, meters, nodes, cloud plans and services.</div>}
      {canEdit && (
        <div className="flex items-center gap-2 mt-3">
          <Plus size={15} className="text-neutral-400" />
          <select className="input max-w-sm" value="" onChange={(e) => add(e.target.value)}>
            <option value="">Add a product or plan…</option>
            {['device', 'software', 'subscription', 'service'].map((t) => (
              <optgroup key={t} label={titleCase(t)}>
                {products?.data?.filter((p) => p.type === t && (!deal.firm || p.firm?._id === deal.firm._id)).map((p) => <option key={p._id} value={p._id}>{p.name} · {inr(p.price)}{p.billingCycle !== 'one_time' ? `/${p.billingCycle.replace('ly', '')}` : ''}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
      )}
      <div className="grid grid-cols-3 gap-3 mt-5">
        <div className="rounded-lg bg-neutral-50 p-3"><div className="text-[12px] text-neutral-500">One-time</div><div className="text-lg font-semibold tabular-nums">{inr(oneTime)}</div></div>
        <div className="rounded-lg bg-brand-50 p-3"><div className="text-[12px] text-brand-700">Recurring (MRR)</div><div className="text-lg font-semibold tabular-nums text-brand-700">{inr(mrr)}<span className="text-sm font-normal">/mo</span></div></div>
        <div className="rounded-lg bg-ink text-white p-3"><div className="text-[12px] text-neutral-400">First-year value</div><div className="text-lg font-semibold tabular-nums">{inr(deal.amountOverride ?? oneTime + mrr * 12)}</div></div>
      </div>
      <div className="text-[11.5px] text-neutral-400 mt-2">Prices exclude GST. {deal.amountOverride != null && 'First-year value is overridden on the deal.'}</div>
    </Section>
  );
}

export default function DealDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { can, meta } = useAuth();
  const { data: deal, loading, reload } = useFetch(`/deals/${id}`);
  const [edit, setEdit] = useState(false);
  const [lost, setLost] = useState(false);
  const [reason, setReason] = useState('');
  const canEdit = can('deals', 'update');

  if (loading && !deal) return <PageLoader />;
  if (!deal) return <Empty title="Deal not found" hint="It may belong to another company. Check the company switcher at the top." />;
  const stages = stagesFor(deal.firm, meta);
  const terms = deal.firm?.terms || {};
  const noun = terms.deal || 'Deal';

  const move = async (stage, lostReason) => {
    if (stage === deal.stage) return;
    if (stage === 'lost' && !lostReason) { setReason(''); setLost(true); return; }
    try {
      await api.patch(`/deals/${id}/stage`, { stage, lostReason });
      toast(stage === 'won' ? `${noun} won! The after-sale track has started.` : `Moved to ${stages.find((x) => x.key === stage)?.label || stage}`);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader back={{ to: '/deals', label: terms.deals || 'Pipeline' }} title={deal.name}
        subtitle={<><CompanyTag company={deal.firm} />{deal.firm && ' · '}{deal.account && <Link to={`/accounts/${deal.account._id}`} className="hover:underline">{deal.account.name}</Link>}{deal.contact && <> · {personName(deal.contact)}</>}</>}
        actions={<>
          {can('deals', 'delete') && <button className="btn-ghost" onClick={async () => { if (window.confirm('Delete deal?')) { await api.del(`/deals/${id}`); nav('/deals'); } }}><Trash2 size={15} /></button>}
          {can('scripts', 'read') && <CallScriptButton deal={deal._id} />}
          {canEdit && <button className="btn-outline" onClick={() => setEdit(true)}><Pencil size={15} /> Edit</button>}
        </>} />
      <StageStepper deal={deal} stages={stages} onMove={move} canEdit={canEdit} />
      <Legend />
      {!['won', 'lost'].includes(deal.stage) && (
        <div className={`card p-3 mb-4 flex flex-wrap items-center gap-2 text-sm ${nextStepLate(deal) ? '!bg-red-50 !border-red-200' : '!bg-blue-50 !border-blue-200'}`}>
          <CalendarClock size={16} className={nextStepLate(deal) ? 'text-red-600' : 'text-blue-600'} />
          <span className="font-medium">Next step:</span>
          {deal.nextStepAt ? <span>{deal.nextStep || 'Follow up'} · {dateTime(deal.nextStepAt)}{nextStepLate(deal) && <b className="text-red-700"> (overdue)</b>}</span> : <span className="text-red-700">none set. Log a call and pick a date.</span>}
          {deal.nextStepAt && <span className="inline-flex items-center gap-1.5 text-neutral-600">· by <Avatar user={deal.nextStepBy || deal.owner} size={18} />{(deal.nextStepBy || deal.owner)?.name}{deal.nextStepBy && <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200">handed over</Badge>}</span>}
          <TeamOnRecord record={deal} />
        </div>
      )}
      {deal.stage === 'won' && <DeliveryTrack deal={deal} canEdit={canEdit} onSaved={reload} />}
      {deal.stage === 'lost' && deal.lostReason && <div className="card p-3 mb-4 text-sm !bg-neutral-50">Lost: {deal.lostReason}</div>}

      <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          <Timeline kind="deal" id={id} refs={{ deal: id, account: deal.account?._id, contact: deal.contact?._id, firm: deal.firm?._id }} to={deal.contact} onChange={reload}
            logCall={(done) => <LogCall key={`${deal.stage}-${deal.updatedAt}`} deal={deal} stages={stages} onDone={done} />}
            conversation={<Conversation deal={id} firm={deal.firm?._id} onSent={reload} />} />
          <LineItems deal={deal} onSaved={reload} canEdit={canEdit} />
        </div>
        <div className="space-y-4">
          <StageChecklist deal={deal} stages={stages} canEdit={canEdit} onSaved={reload} />
          <Section title={noun}>
            <InfoRow label="Probability">{deal.probability}%</InfoRow>
            <InfoRow label="Weighted value">{inr(deal.weightedValue)}</InfoRow>
            <InfoRow label="Expected close">{date(deal.expectedCloseDate)}</InfoRow>
            {deal.firm?.key === 'harmonica' && <InfoRow label="Sites / devices">{[deal.sites, deal.devices].map((v) => v ?? '—').join(' / ')}</InfoRow>}
            <InfoRow label="Source">{meta.sourceLabels?.[deal.source] || titleCase(deal.source)}</InfoRow>
            <DealDetailsRows deal={deal} />
            <InfoRow label="Owner">{deal.owner && <span className="inline-flex items-center gap-2"><Avatar user={deal.owner} size={20} />{deal.owner.name}</span>}</InfoRow>
            {deal.useCases?.length > 0 && <div className="flex flex-wrap gap-1.5 pt-3">{deal.useCases.map((u) => <Badge key={u}>{u}</Badge>)}</div>}
          </Section>
          {deal.contact && (
            <Section title="Main contact">
              <Link to={`/contacts/${deal.contact._id}`} className="font-medium hover:underline">{personName(deal.contact)}</Link>
              <div className="text-sm text-neutral-500 mt-1">{deal.contact.email}</div>
              <div className="text-sm text-neutral-500">{deal.contact.phone}</div>
            </Section>
          )}
          <PersonaCardFor deal={deal} />
          {deal.competitorNotes && <Section title="Competition (internal)"><p className="text-sm text-neutral-600 whitespace-pre-line">{deal.competitorNotes}</p></Section>}
          <Section title="Stage history">
            {[...(deal.stageHistory || [])].reverse().map((h, i) => (
              <div key={i} className="flex items-center gap-2 text-sm py-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: stageColor(h.stage, stages) }} />
                <span className="font-medium">{stages.find((x) => x.key === h.stage)?.label || titleCase(h.stage)}</span>
                <span className="text-neutral-400 ml-auto text-[12px]">{dateTime(h.at)}</span>
              </div>
            ))}
          </Section>
        </div>
      </div>

      <RecordDrawer open={edit} onClose={() => setEdit(false)} title={`Edit ${noun.toLowerCase()}`} endpoint="/deals" fields={dealFields} record={deal} onSaved={reload} transform={(b) => { delete b.stage; return b; }} />
      <Modal open={lost} onClose={() => setLost(false)} title={`Why was this ${noun.toLowerCase()} lost?`} footer={<><button className="btn-outline" onClick={() => setLost(false)}>Cancel</button><button className="btn-primary" disabled={!reason} onClick={() => { setLost(false); move('lost', reason); }}>Mark lost</button></>}>
        <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Price, budget deferred, chose another vendor…" />
      </Modal>
    </div>
  );
}

function PersonaCardFor({ deal }) {
  const { byId } = useCompany();
  return <PersonaCard company={byId(deal.firm)} personaKey={deal.persona} />;
}

function DealDetailsRows({ deal }) {
  const { byId } = useCompany();
  return <CompanyDetails company={byId(deal.firm)} kind="deal" details={deal.details} />;
}

/** After-sale track: what happens once the deal is won (project delivery, onboarding, event payout). */
function DeliveryTrack({ deal, canEdit, onSaved }) {
  const toast = useToast();
  const { byId } = useCompany();
  const steps = byId(deal.firm)?.delivery || deal.firm?.delivery || [];
  if (!steps.length) return null;
  const at = steps.findIndex((s) => s.key === deal.delivery?.stage);
  const move = async (key) => {
    try {
      await api.patch(`/deals/${deal._id}/delivery`, { stage: key });
      toast('After-sale step updated');
      onSaved();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  const when = Object.fromEntries((deal.delivery?.history || []).map((h) => [h.stage, h.at]));
  return (
    <div className="card p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <PackageCheck size={16} className="text-emerald-600" />
        <span className="font-semibold text-[14px]">After the sale</span>
        <span className="text-[12.5px] text-neutral-500">Keep this moving: it is what brings the customer back.</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {steps.map((s, i) => {
          const done = i < at;
          const current = i === at;
          return (
            <button key={s.key} disabled={!canEdit} onClick={() => move(s.key)} title={when[s.key] ? `Reached ${dateTime(when[s.key])}` : 'Mark as the current step'}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 h-8 text-[12.5px] transition ${current ? 'bg-emerald-600 border-emerald-600 text-white font-medium' : done ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'}`}>
              {done && <Check size={13} />}<span className="tabular-nums opacity-60">{i + 1}</span>{s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
