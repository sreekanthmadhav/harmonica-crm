import { useState } from 'react';
import { Phone, Check, UserRoundCheck } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { useToast } from './Toast.jsx';
import { Spinner } from './ui.jsx';
import { LEAD_STATUS_LABEL } from '../lib/constants.js';

const OUTCOMES = [
  ['connected', 'Spoke to them'], ['no_answer', 'No answer'], ['busy', 'Busy'], ['call_back', 'Call back later'], ['wrong_number', 'Wrong number'],
];
const TYPES = [['call', 'Call'], ['meeting', 'Meeting'], ['site_visit', 'Site visit'], ['demo', 'Demo'], ['whatsapp', 'WhatsApp chat']];
const LEAD_STEPS = ['new', 'contacted', 'qualified', 'unqualified'];

const inDays = (d) => {
  const x = new Date();
  x.setDate(x.getDate() + d);
  x.setHours(10, 0, 0, 0);
  return x;
};
const toInput = (d) => (d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

/**
 * Log call: what happened, what the customer said, and what happens next, in one save.
 * For a lead it also sets the status; for a deal it ticks this stage's checklist and can move the stage.
 * An open lead or deal always leaves with a dated next step, which becomes the task in My day.
 */
export default function LogCall({ lead, deal, stages = [], onDone }) {
  const toast = useToast();
  const record = deal || lead;
  const stage = deal ? stages.find((s) => s.key === deal.stage) : null;
  const ticks = deal?.checks?.[deal.stage] || {};
  const [f, setF] = useState({
    type: 'call', outcome: 'connected', notes: '',
    leadStatus: lead?.status === 'new' ? 'contacted' : lead?.status,
    stage: deal?.stage, checks: [], lostReason: '',
    nextStep: deal?.nextStep || '', nextStepAt: '', by: '', brief: '',
  });
  const { session } = useAuth();
  const people = useFetch('/team/people').data?.data || [];
  const ownerId = String(record?.owner?._id || record?.owner || '');
  const handedTo = f.by && f.by !== ownerId ? people.find((p) => p._id === f.by) : null;
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const closing = lead ? f.leadStatus === 'unqualified' : ['won', 'lost'].includes(f.stage);
  const needsDate = !closing && !f.nextStepAt;

  const save = async () => {
    setBusy(true);
    try {
      await api.post('/calls', {
        ...(deal ? { deal: deal._id } : { lead: lead._id }),
        type: f.type, outcome: f.outcome, notes: f.notes || undefined,
        nextStep: f.nextStep || undefined,
        nextStepAt: closing ? null : f.nextStepAt ? new Date(f.nextStepAt).toISOString() : undefined,
        ...(!closing && f.by ? { nextStepBy: f.by, handoffNote: handedTo ? f.brief || undefined : undefined } : {}),
        ...(lead ? { leadStatus: f.leadStatus } : { stage: f.stage, checks: f.checks, lostReason: f.lostReason || undefined }),
      });
      toast(handedTo ? `Saved. ${handedTo.name} gets the call in their My day, with an alert.` : 'Saved. The next step is in My day.');
      setF((x) => ({ ...x, notes: '', checks: [], nextStepAt: '', by: '', brief: '' }));
      onDone?.();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const chip = (on) => `chip ${on ? 'bg-ink text-white border-ink' : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400'}`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {TYPES.map(([v, l]) => <button key={v} type="button" className={chip(f.type === v)} onClick={() => set('type', v)}>{l}</button>)}
      </div>
      {f.type === 'call' && (
        <div className="flex flex-wrap gap-1.5">
          {OUTCOMES.map(([v, l]) => <button key={v} type="button" className={chip(f.outcome === v)} onClick={() => set('outcome', v)}>{l}</button>)}
        </div>
      )}
      <textarea className="input" rows={3} value={f.notes} onChange={(e) => set('notes', e.target.value)}
        placeholder="What did the customer say? Needs, quantities, objections, who else decides…" />

      {lead && (
        <div>
          <div className="label">Lead status</div>
          <div className="flex flex-wrap gap-1.5">
            {LEAD_STEPS.map((s) => <button key={s} type="button" className={chip(f.leadStatus === s)} onClick={() => set('leadStatus', s)}>{LEAD_STATUS_LABEL[s]}</button>)}
          </div>
        </div>
      )}

      {deal && stage?.checklist?.length > 0 && (
        <div>
          <div className="label">Done on this call ({stage.label})</div>
          <div className="space-y-1">
            {stage.checklist.map((c) => {
              const already = Boolean(ticks[c.key]);
              const on = already || f.checks.includes(c.key);
              return (
                <label key={c.key} className={`flex items-center gap-2 text-[13px] ${already ? 'text-neutral-400' : ''}`}>
                  <input type="checkbox" className="accent-emerald-600 h-4 w-4" disabled={already} checked={on}
                    onChange={() => set('checks', on ? f.checks.filter((k) => k !== c.key) : [...f.checks, c.key])} />
                  {c.label}{already && <Check size={13} className="text-emerald-600" />}
                </label>
              );
            })}
          </div>
        </div>
      )}

      {deal && (
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <div className="label">Stage after this</div>
            <select className="input" value={f.stage} onChange={(e) => set('stage', e.target.value)}>
              {stages.map((s) => <option key={s.key} value={s.key}>{s.key === deal.stage ? `${s.label} (stay)` : s.label}</option>)}
            </select>
          </div>
          {f.stage === 'lost' && (
            <div>
              <div className="label">Why lost</div>
              <input className="input" value={f.lostReason} onChange={(e) => set('lostReason', e.target.value)} placeholder="Price, budget deferred, chose another vendor…" />
            </div>
          )}
        </div>
      )}

      {!closing && (
        <div className="rounded-lg border border-neutral-200 p-3">
          <div className="label">Next step</div>
          <div className="grid sm:grid-cols-[1fr_200px] gap-2">
            <input className="input" value={f.nextStep} onChange={(e) => set('nextStep', e.target.value)} placeholder={deal ? 'e.g. Send proposal, pilot review' : 'e.g. Call back with pricing'} />
            <input type="datetime-local" className="input" value={f.nextStepAt} onChange={(e) => set('nextStepAt', e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {[['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7], ['In 2 weeks', 14]].map(([l, d]) => (
              <button key={l} type="button" className="chip bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400" onClick={() => set('nextStepAt', toInput(inDays(d)))}>{l}</button>
            ))}
          </div>
          {needsDate && <div className="text-[12px] text-red-600 mt-2">Pick a date: every open {deal ? 'deal' : 'lead'} keeps one dated next step.</div>}
          <div className="mt-3">
            <div className="label flex items-center gap-1.5"><UserRoundCheck size={13} /> Who makes this call</div>
            <WhoCalls people={people} value={f.by} onChange={(v) => set('by', v)} ownerId={ownerId} meId={String(session?.user?._id || session?.user?.id || '')} ownerName={record?.owner?.name} />
            {handedTo && (
              <div className="mt-2 rounded-lg bg-indigo-50 border border-indigo-100 p-2.5">
                <div className="text-[12.5px] text-indigo-900 mb-1.5">{handedTo.name} gets this in their My day on that date, with an alert and an email. If it is not made, you are told after 2 hours and the managers after a day.</div>
                <textarea className="input bg-white" rows={2} value={f.brief} onChange={(e) => set('brief', e.target.value)} placeholder={`Brief for ${handedTo.name.split(' ')[0]}: what the customer asked, what to cover on the call`} />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button className="btn-dark btn-sm" disabled={busy || needsDate || (f.stage === 'lost' && !f.lostReason && !record.lostReason)} onClick={save}>
          {busy ? <Spinner className="!text-white" /> : <><Phone size={14} /> Save</>}
        </button>
      </div>
    </div>
  );
}

const GROUPS = [['manager', 'My managers'], ['technical', 'Technical team'], ['report', 'My team'], ['other', 'Others']];

/** The person picker: the record's owner first, then the caller's managers up the line, the technical team and the rest. */
function WhoCalls({ people, value, onChange, ownerId, meId, ownerName }) {
  const owner = people.find((p) => p._id === ownerId);
  const ownerLabel = ownerId && ownerId === meId ? 'Me' : `${owner?.name || ownerName || 'The owner'} (owner)`;
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{ownerLabel}</option>
      {ownerId !== meId && meId && people.some((p) => p._id === meId) && <option value={meId}>Me</option>}
      {GROUPS.map(([rel, label]) => {
        const list = people.filter((p) => p.relation === rel && p._id !== ownerId);
        return list.length ? (
          <optgroup key={rel} label={label}>
            {list.map((p) => <option key={p._id} value={p._id}>{p.name} · {p.title || p.roleLabel}</option>)}
          </optgroup>
        ) : null;
      })}
    </select>
  );
}
