import { useState } from 'react';
import { Phone, Users, MapPin, Mail, MessageCircle, CheckSquare, StickyNote, MonitorPlay, Send, Bot, Check, Clock, Linkedin } from 'lucide-react';
import { api } from '../api/client.js';
import { useFetch } from '../api/hooks.js';
import { useToast } from './Toast.jsx';
import { Avatar, Badge, Empty, Spinner, Tabs } from './ui.jsx';
import { dateTime, relative, titleCase } from '../lib/format.js';
import { MSG_STATUS_STYLE } from '../lib/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';

export const ACTIVITY_ICON = { call: Phone, meeting: Users, site_visit: MapPin, email: Mail, whatsapp: MessageCircle, task: CheckSquare, note: StickyNote, demo: MonitorPlay };
const CHANNEL_ICON = { email: Mail, whatsapp: MessageCircle, sms: MessageCircle, linkedin: Linkedin, facebook: Send, instagram: Send };

function Composer({ refs, onDone, to, logCall, conversation }) {
  const toast = useToast();
  const { meta, can } = useAuth();
  const { isAll, companies, current } = useCompany();
  const [firm, setFirm] = useState(refs.firm || (isAll ? '' : current));
  const [tab, setTab] = useState(logCall ? 'call' : 'note');
  const [form, setForm] = useState({ type: 'call', subject: '', notes: '', dueAt: '', channel: 'email', to: '', body: '', msgSubject: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const recipient = form.to || (form.channel === 'email' ? to?.email : to?.whatsapp || to?.phone) || '';

  const submit = async () => {
    setBusy(true);
    try {
      if (tab === 'message') {
        await api.post('/messages', { channel: form.channel, to: recipient, subject: form.msgSubject, body: form.body, ...refs, firm: firm || undefined });
        toast('Message sent');
      } else {
        await api.post('/activities', {
          type: tab === 'note' ? 'note' : form.type,
          subject: form.subject || (tab === 'note' ? form.notes.slice(0, 60) : ''),
          notes: form.notes,
          dueAt: tab === 'task' && form.dueAt ? new Date(form.dueAt).toISOString() : undefined,
          done: tab === 'note',
          ...refs,
          firm: firm || undefined,
        });
        toast(tab === 'note' ? 'Note added' : 'Activity scheduled');
      }
      setForm((f) => ({ ...f, subject: '', notes: '', body: '', msgSubject: '', dueAt: '' }));
      onDone();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card p-4 mb-4">
      <Tabs value={tab} onChange={setTab} tabs={[
        ...(logCall ? [{ value: 'call', label: 'Log call' }] : []),
        ...(conversation ? [{ value: 'conversation', label: 'Email / WhatsApp' }] : can('messages', 'create') ? [{ value: 'message', label: 'Email / WhatsApp' }] : []),
        { value: 'note', label: 'Note' },
        { value: 'task', label: 'Task' },
      ]} />
      {tab === 'call' && logCall(onDone)}
      {tab === 'conversation' && conversation}
      {tab === 'note' && <textarea className="input" rows={3} placeholder="What happened? Site details, objections, next steps…" value={form.notes} onChange={set('notes')} />}
      {tab === 'task' && (
        <div className="grid grid-cols-6 gap-3">
          <select className="input col-span-2" value={form.type} onChange={set('type')}>{meta?.activityTypes?.filter((t) => t !== 'note').map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}</select>
          <input className="input col-span-4" placeholder="Subject, e.g. Site visit with chief engineer" value={form.subject} onChange={set('subject')} />
          <input type="datetime-local" className="input col-span-2" value={form.dueAt} onChange={set('dueAt')} />
          <input className="input col-span-4" placeholder="Notes (optional)" value={form.notes} onChange={set('notes')} />
        </div>
      )}
      {tab === 'message' && (
        <div className="grid grid-cols-6 gap-3">
          <select className="input col-span-2" value={form.channel} onChange={set('channel')}>{['email', 'whatsapp', 'sms'].map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}</select>
          <input className="input col-span-4" placeholder={form.channel === 'email' ? 'Email address' : 'Phone with country code'} value={recipient} onChange={set('to')} />
          {form.channel === 'email' && <input className="input col-span-6" placeholder="Subject" value={form.msgSubject} onChange={set('msgSubject')} />}
          <textarea className="input col-span-6" rows={4} placeholder="Message" value={form.body} onChange={set('body')} />
        </div>
      )}
      {['note', 'task', 'message'].includes(tab) && <div className="flex justify-end items-center gap-2 mt-3">
        {!refs.firm && isAll && (
          <select className="input !w-auto !h-8 text-[13px]" value={firm} onChange={(e) => setFirm(e.target.value)}>
            <option value="">For which company?</option>
            {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        )}
        <button className="btn-dark btn-sm" disabled={busy || (!firm && isAll) || (tab === 'note' && !form.notes) || (tab === 'task' && !form.subject) || (tab === 'message' && (!form.body || !recipient))} onClick={submit}>
          {busy ? <Spinner className="!text-white" /> : tab === 'message' ? <><Send size={14} /> Send</> : 'Save'}
        </button>
      </div>}
    </div>
  );
}

export function TimelineItem({ entry, onToggle }) {
  if (entry.kind === 'message') {
    const m = entry.item;
    const Icon = CHANNEL_ICON[m.channel] || Send;
    return (
      <div className="flex gap-3">
        <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${m.direction === 'inbound' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}><Icon size={15} /></div>
        <div className="flex-1 min-w-0 pb-5">
          <div className="flex items-center gap-2 flex-wrap text-[13px]">
            <span className="font-medium">{m.direction === 'inbound' ? 'Reply received' : `${titleCase(m.channel)} ${m.status === 'queued' ? 'scheduled' : 'sent'}`}</span>
            <Badge className={MSG_STATUS_STYLE[m.status]}>{m.status}</Badge>
            {m.automation && <Badge className="bg-violet-50 text-violet-700 border-violet-200"><Bot size={11} />{m.automation.name}</Badge>}
            {m.campaign && <Badge>{m.campaign.name}</Badge>}
            {m.simulated && <Badge className="bg-neutral-50 text-neutral-400 border-neutral-200">simulated</Badge>}
            <span className="text-neutral-400 ml-auto text-[12px]" title={dateTime(entry.at)}>{relative(entry.at)}</span>
          </div>
          {m.subject && <div className="text-sm font-medium mt-1">{m.subject}</div>}
          <div className="text-sm text-neutral-600 mt-0.5 whitespace-pre-line line-clamp-4">{m.body}</div>
          {m.error && <div className="text-[12px] text-brand-700 mt-1">{m.error}</div>}
        </div>
      </div>
    );
  }
  const a = entry.item;
  const Icon = ACTIVITY_ICON[a.type] || CheckSquare;
  const overdue = !a.done && a.dueAt && new Date(a.dueAt) < new Date();
  return (
    <div className="flex gap-3">
      <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${a.system ? 'bg-neutral-100 text-neutral-500' : 'bg-brand-50 text-brand-700'}`}><Icon size={15} /></div>
      <div className="flex-1 min-w-0 pb-5">
        <div className="flex items-center gap-2 flex-wrap text-[13px]">
          {a.type !== 'note' && (
            <button onClick={() => onToggle(a)} className={`h-4 w-4 rounded border flex items-center justify-center ${a.done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-neutral-300 hover:border-ink'}`}>{a.done && <Check size={11} strokeWidth={3} />}</button>
          )}
          <span className={`font-medium ${a.done && a.type !== 'note' ? 'line-through text-neutral-400' : ''}`}>{a.subject}</span>
          <Badge>{titleCase(a.type)}</Badge>
          {overdue && <Badge className="bg-red-50 text-red-700 border-red-200"><Clock size={11} />Overdue</Badge>}
          <span className="text-neutral-400 ml-auto text-[12px] flex items-center gap-1.5" title={dateTime(entry.at)}>{a.owner && <Avatar user={a.owner} size={18} />}{relative(entry.at)}</span>
        </div>
        {a.notes && a.notes !== a.subject && <div className="text-sm text-neutral-600 mt-1 whitespace-pre-line">{a.notes}</div>}
        {a.role === 'next_step' && !a.done && <div className="text-[12px] text-blue-700 mt-0.5">Next step</div>}
        {a.dueAt && !a.done && <div className="text-[12px] text-neutral-500 mt-0.5">Due {dateTime(a.dueAt)}</div>}
      </div>
    </div>
  );
}

/** Activity + message history for any record, with composer. */
export default function Timeline({ kind, id, refs, to, logCall, conversation, onChange }) {
  const { data, loading, reload } = useFetch(`/timeline/${kind}/${id}`);
  const toggle = async (a) => {
    await api.patch(`/activities/${a._id}`, { done: !a.done });
    reload();
  };
  return (
    <div>
      <Composer refs={refs} onDone={() => { reload(); onChange?.(); }} to={to} logCall={logCall} conversation={conversation} />
      <div className="card p-5">
        <div className="text-[13px] font-semibold mb-4">History</div>
        {loading && !data ? <Spinner /> : data?.items?.length ? (
          <div className="relative">
            <div className="absolute left-4 top-2 bottom-2 w-px bg-neutral-200" />
            <div className="relative">{data.items.map((e) => <TimelineItem key={e.item._id} entry={e} onToggle={toggle} />)}</div>
          </div>
        ) : <Empty title="No history yet" hint="Log a call, add a note or send a message." />}
      </div>
    </div>
  );
}
