import { useState } from 'react';
import { Plus, Zap, Mail, MessageCircle, CheckSquare, Clock, Trash2, Pencil, Power, Linkedin } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany, stagesFor } from '../context/CompanyContext.jsx';
import { CompanyTag } from '../components/CompanySwitcher.jsx';
import { useToast } from '../components/Toast.jsx';
import { Badge, Drawer, Empty, Field, PageHeader, PageLoader } from '../components/ui.jsx';
import { titleCase, num } from '../lib/format.js';

const EVENT_LABEL = {
  'lead.created': 'A lead is created',
  'lead.status_changed': 'A lead changes status',
  'deal.created': 'A deal is created',
  'deal.stage_changed': 'A deal moves stage',
  'deal.won': 'A deal is won',
  'deal.lost': 'A deal is lost',
  'subscription.renewal_due': 'A subscription renews in 30 days',
};
const CONDITION_FIELDS = {
  lead: [['source', 'leadSources'], ['status', 'leadStatuses'], ['industry', 'industries']],
  deal: [['stage', 'dealStages'], ['source', 'leadSources']],
  subscription: [['billingCycle', null]],
};
const STEP_ICON = { email: Mail, whatsapp: MessageCircle, sms: MessageCircle, linkedin: Linkedin };

function delayLabel(m) {
  if (!m) return 'Immediately';
  if (m % 1440 === 0) return `After ${m / 1440} day${m === 1440 ? '' : 's'}`;
  if (m % 60 === 0) return `After ${m / 60} hour${m === 60 ? '' : 's'}`;
  return `After ${m} min`;
}

function Editor({ value, onClose, onSaved }) {
  const { meta } = useAuth();
  const co = useCompany();
  const toast = useToast();
  const [a, setA] = useState({ ...value, firm: value.firm?._id || value.firm || (co.isAll ? '' : co.current) });
  const firmDoc = co.byId(a.firm);
  const options = { ...meta, dealStages: stagesFor(firmDoc, meta), useCasesList: firmDoc?.useCases };
  const kind = a.trigger.event.split('.')[0];
  const setStep = (i, patch) => setA((s) => ({ ...s, steps: s.steps.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const save = async () => {
    try {
      const body = { firm: a.firm || undefined, name: a.name, description: a.description, active: a.active, stopOnReply: a.stopOnReply, trigger: a.trigger, steps: a.steps };
      if (a._id) await api.patch(`/automations/${a._id}`, body);
      else await api.post('/automations', body);
      toast('Automation saved');
      onSaved();
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <Drawer open onClose={onClose} title={a._id ? 'Edit automation' : 'New automation'} width="max-w-2xl" footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={!a.name || !a.steps.length || !a.firm}>Save</button></>}>
      <div className="space-y-4">
        {co.isAll && !a._id && <Field label="Company"><select className="input" value={a.firm} onChange={(e) => setA({ ...a, firm: e.target.value })}><option value="">Pick a company…</option>{co.companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>}
        <Field label="Name"><input className="input" value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} /></Field>
        <Field label="Description"><input className="input" value={a.description || ''} onChange={(e) => setA({ ...a, description: e.target.value })} /></Field>
        <div className="rounded-xl border-2 border-dashed border-neutral-200 p-4">
          <div className="kicker mb-2 flex items-center gap-1.5"><Zap size={12} /> When</div>
          <select className="input" value={a.trigger.event} onChange={(e) => setA({ ...a, trigger: { event: e.target.value, conditions: {} } })}>
            {meta.triggerEvents.map((e) => <option key={e} value={e}>{EVENT_LABEL[e] || e}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-3 mt-3">
            {(CONDITION_FIELDS[kind] || []).map(([f, opt]) => (
              <Field key={f} label={`and ${titleCase(f)} is`}>
                <select className="input" value={a.trigger.conditions?.[f] || ''} onChange={(e) => setA({ ...a, trigger: { ...a.trigger, conditions: { ...a.trigger.conditions, [f]: e.target.value || undefined } } })}>
                  <option value="">any</option>
                  {(opt ? options[opt] : ['monthly', 'quarterly', 'yearly']).map((o) => { const v = o.key || o; return <option key={v} value={v}>{o.label || titleCase(v)}</option>; })}
                </select>
              </Field>
            ))}
          </div>
        </div>
        <div className="kicker">Then</div>
        {a.steps.map((s, i) => (
          <div key={i} className="rounded-xl border border-neutral-200 p-4 relative">
            <button className="absolute top-3 right-3 p-1 hover:bg-neutral-100 rounded" onClick={() => setA({ ...a, steps: a.steps.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Wait (minutes)" hint={delayLabel(s.delayMinutes)}><input type="number" min={0} className="input" value={s.delayMinutes} onChange={(e) => setStep(i, { delayMinutes: Number(e.target.value) })} /></Field>
              <Field label="Action"><select className="input" value={s.action} onChange={(e) => setStep(i, { action: e.target.value })}><option value="send_message">Send message</option><option value="create_task">Create task for owner</option></select></Field>
              {s.action === 'send_message' && <Field label="Channel"><select className="input" value={s.channel} onChange={(e) => setStep(i, { channel: e.target.value })}>{['email', 'whatsapp', 'sms'].map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}</select></Field>}
            </div>
            {(s.action === 'create_task' || s.channel === 'email') && <Field label={s.action === 'create_task' ? 'Task subject' : 'Subject'} className="mt-3"><input className="input" value={s.subject || ''} onChange={(e) => setStep(i, { subject: e.target.value })} /></Field>}
            <Field label={s.action === 'create_task' ? 'Task notes' : 'Message'} className="mt-3" hint="Placeholders: {{contact.firstName}} {{contact.name}} {{company}} {{owner.name}} {{owner.phone}} {{deal.name}} {{subscription.planName}}">
              <textarea className="input" rows={4} value={s.body} onChange={(e) => setStep(i, { body: e.target.value })} />
            </Field>
          </div>
        ))}
        <button className="btn-outline w-full" onClick={() => setA({ ...a, steps: [...a.steps, { delayMinutes: a.steps.length ? 1440 : 0, action: 'send_message', channel: 'email', subject: '', body: '' }] })}><Plus size={15} /> Add step</button>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600 h-4 w-4" checked={a.stopOnReply} onChange={(e) => setA({ ...a, stopOnReply: e.target.checked })} /> Stop remaining messages when the person replies</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600 h-4 w-4" checked={a.active} onChange={(e) => setA({ ...a, active: e.target.checked })} /> Active</label>
      </div>
    </Drawer>
  );
}

export default function Automations() {
  const { can } = useAuth();
  const toast = useToast();
  const { data, loading, reload } = useFetch('/automations', { limit: 100 });
  const [editing, setEditing] = useState(null);
  const rows = data?.data || [];
  const toggle = async (a) => {
    await api.patch(`/automations/${a._id}`, { active: !a.active });
    toast(a.active ? 'Paused' : 'Activated');
    reload();
  };
  const remove = async (a) => {
    if (!window.confirm(`Delete “${a.name}”?`)) return;
    await api.del(`/automations/${a._id}`);
    reload();
  };
  return (
    <div>
      <PageHeader kicker="Grow" title="Automations" subtitle="Follow-up sequences that run on their own across email, WhatsApp and tasks. They respect each person's opt-in."
        actions={can('automations', 'create') && <button className="btn-primary" onClick={() => setEditing({ name: '', active: true, stopOnReply: true, trigger: { event: 'lead.created', conditions: {} }, steps: [] })}><Plus size={16} /> New automation</button>} />
      {loading && !data ? <PageLoader /> : rows.length ? (
        <div className="space-y-4">
          {rows.map((a) => (
            <div key={a._id} className={`card p-5 ${a.active ? '' : 'opacity-60'}`}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><span className="font-semibold">{a.name}</span><CompanyTag company={a.firm} />{a.active ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Active</Badge> : <Badge>Paused</Badge>}</div>
                  {a.description && <div className="text-[13px] text-neutral-500 mt-0.5">{a.description}</div>}
                </div>
                <div className="flex gap-4 text-center text-[12px] text-neutral-500">
                  <div><div className="text-base font-semibold text-ink">{num(a.stats?.triggered)}</div>triggered</div>
                  <div><div className="text-base font-semibold text-ink">{num(a.stats?.sent)}</div>sent</div>
                  <div><div className="text-base font-semibold text-brand-700">{num(a.stats?.failed)}</div>failed</div>
                </div>
                {can('automations', 'update') && (
                  <div className="flex gap-1">
                    <button className="btn-ghost btn-sm" title={a.active ? 'Pause' : 'Activate'} onClick={() => toggle(a)}><Power size={15} /></button>
                    <button className="btn-ghost btn-sm" onClick={() => setEditing(a)}><Pencil size={15} /></button>
                    {can('automations', 'delete') && <button className="btn-ghost btn-sm" onClick={() => remove(a)}><Trash2 size={15} /></button>}
                  </div>
                )}
              </div>
              <div className="flex items-stretch gap-2 mt-4 overflow-x-auto pb-1 scrollbar-thin">
                <div className="shrink-0 rounded-lg bg-ink text-white px-3 py-2.5 w-52">
                  <div className="text-[10.5px] uppercase tracking-wider text-brand-500 font-semibold flex items-center gap-1"><Zap size={11} /> Trigger</div>
                  <div className="text-[13px] font-medium mt-1">{EVENT_LABEL[a.trigger.event]}</div>
                  {Object.entries(a.trigger.conditions || {}).filter(([, v]) => v).map(([k, v]) => <div key={k} className="text-[11.5px] text-neutral-400">{titleCase(k)} = {titleCase(String(v))}</div>)}
                </div>
                {a.steps.map((s, i) => {
                  const Icon = s.action === 'create_task' ? CheckSquare : STEP_ICON[s.channel] || Mail;
                  return (
                    <div key={i} className="flex items-center gap-2 shrink-0">
                      <div className="flex flex-col items-center text-[10.5px] text-neutral-400 w-20 text-center"><Clock size={12} />{delayLabel(s.delayMinutes)}<div className="h-px w-full bg-neutral-300 mt-1" /></div>
                      <div className="rounded-lg border border-neutral-200 px-3 py-2.5 w-56">
                        <div className="text-[10.5px] uppercase tracking-wider text-neutral-500 font-semibold flex items-center gap-1"><Icon size={11} /> {s.action === 'create_task' ? 'Task' : titleCase(s.channel)}</div>
                        <div className="text-[12.5px] mt-1 line-clamp-2">{s.subject || s.body}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : <div className="card"><Empty title="No automations" /></div>}
      {editing && <Editor value={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </div>
  );
}
