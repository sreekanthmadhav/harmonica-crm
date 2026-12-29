import { useRef, useState } from 'react';
import { Mail, MessageCircle, Paperclip, Send, X, Inbox, ExternalLink, Bot } from 'lucide-react';
import { api } from '../api/client.js';
import { useFetch } from '../api/hooks.js';
import { useToast } from './Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Empty, Spinner } from './ui.jsx';
import { dateTime, relative } from '../lib/format.js';

const MAX = 3 * 1024 * 1024;
const kb = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const readAsBase64 = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1]);
  r.onerror = reject;
  r.readAsDataURL(file);
});

function Bubble({ m }) {
  const toast = useToast();
  const inbound = m.direction === 'inbound';
  const Icon = m.channel === 'email' ? Mail : MessageCircle;
  return (
    <div className={`flex ${inbound ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${inbound ? 'bg-neutral-100 rounded-tl-sm' : m.channel === 'whatsapp' ? 'bg-emerald-50 border border-emerald-100 rounded-tr-sm' : 'bg-blue-50 border border-blue-100 rounded-tr-sm'}`}>
        <div className="flex items-center gap-1.5 text-[11.5px] text-neutral-500 mb-0.5 flex-wrap">
          <Icon size={12} />
          <span>{inbound ? 'From them' : m.createdBy?.name || (m.automation ? 'Automation' : 'Us')}</span>
          {m.automation && <Badge className="bg-violet-50 text-violet-700 border-violet-200"><Bot size={10} />{m.automation.name}</Badge>}
          {m.manual && <span>· logged by hand</span>}
          {m.simulated && <span>· test mode, not really sent</span>}
          {m.status === 'queued' && <span>· scheduled {dateTime(m.scheduledAt)}</span>}
          {m.status === 'failed' && <span className="text-red-600">· failed: {m.error}</span>}
          <span title={dateTime(m.sentAt || m.scheduledAt)}>· {relative(m.sentAt || m.scheduledAt)}</span>
        </div>
        {m.subject && <div className="text-[13.5px] font-medium">{m.subject}</div>}
        <div className="text-[13.5px] text-neutral-800 whitespace-pre-line">{m.body}</div>
        {m.attachments?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {m.attachments.map((a) => (
              <button key={a.attachment} className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[12px] hover:border-neutral-400"
                onClick={() => api.download(`/messages/attachments/${a.attachment}`, a.name).catch((e) => toast(e.message, 'error'))}>
                <Paperclip size={11} />{a.name} <span className="text-neutral-400">{kb(a.size)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Conversation: every email and WhatsApp with this person, in and out, in one thread.
 * Send email (with attachments) or WhatsApp from here, or log a reply that came in elsewhere.
 */
export default function Conversation({ lead, deal, contact, firm, onSent }) {
  const toast = useToast();
  const { can } = useAuth();
  const params = deal ? { deal } : lead ? { lead } : { contact };
  const { data, loading, reload } = useFetch('/messages/conversation', params);
  const [channel, setChannel] = useState('email');
  const [mode, setMode] = useState('send');
  const [f, setF] = useState({ to: '', subject: '', body: '' });
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const who = data?.to || {};
  const to = f.to || (channel === 'email' ? who.email : who.whatsapp || who.phone) || '';
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const addFiles = async (list) => {
    for (const file of list) {
      if (file.size > MAX) { toast(`${file.name} is over 3 MB. Compress it or send a link.`, 'error'); continue; }
      try {
        const data64 = await readAsBase64(file);
        const up = await api.post('/messages/attachments', { name: file.name, type: file.type, data: data64, lead, deal, contact });
        setFiles((x) => [...x, up]);
      } catch (err) {
        toast(err.message, 'error');
      }
    }
  };

  const send = async (via = 'crm') => {
    setBusy(true);
    try {
      const refs = { lead, deal, contact, firm };
      await api.post('/messages', {
        channel, to, subject: channel === 'email' ? f.subject : undefined, body: f.body, ...refs,
        attachments: files.map((x) => x._id), direction: mode === 'log' ? 'inbound' : 'outbound', via,
      });
      if (via === 'app') window.open(`https://wa.me/${to.replace(/[^\d]/g, '')}?text=${encodeURIComponent(f.body)}`, '_blank', 'noreferrer');
      toast(mode === 'log' ? 'Reply logged' : via === 'app' ? 'Logged. Finish sending in WhatsApp.' : 'Sent');
      setF({ to: '', subject: '', body: '' });
      setFiles([]);
      reload();
      onSent?.();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const rows = data?.data || [];
  return (
    <div>
      <div className="space-y-2.5 max-h-[460px] overflow-y-auto scrollbar-thin pr-1 mb-4">
        {loading && !data ? <Spinner /> : rows.length ? rows.map((m) => <Bubble key={m._id} m={m} />) : (
          <Empty title="No emails or WhatsApp messages yet" hint="Messages you send from here, replies that come in, and automated follow-ups all show in this thread." />
        )}
      </div>
      {can('messages', 'create') && (
        <div className="rounded-xl border border-neutral-200 p-3">
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            {[['email', 'Email', Mail], ['whatsapp', 'WhatsApp', MessageCircle]].map(([v, l, I]) => (
              <button key={v} type="button" onClick={() => { setChannel(v); if (v !== 'email') setFiles([]); }} className={`chip ${channel === v ? 'bg-ink text-white border-ink' : 'bg-white text-neutral-600 border-neutral-200'}`}><I size={12} /> {l}</button>
            ))}
            <span className="mx-1 h-4 w-px bg-neutral-200" />
            <button type="button" onClick={() => setMode('send')} className={`chip ${mode === 'send' ? 'bg-neutral-800 text-white border-neutral-800' : 'bg-white text-neutral-600 border-neutral-200'}`}><Send size={12} /> Send</button>
            <button type="button" onClick={() => setMode('log')} className={`chip ${mode === 'log' ? 'bg-neutral-800 text-white border-neutral-800' : 'bg-white text-neutral-600 border-neutral-200'}`} title="They replied outside the CRM: paste it here so the thread is complete"><Inbox size={12} /> Log a reply</button>
          </div>
          <div className="grid gap-2">
            <input className="input" value={to} onChange={set('to')} placeholder={mode === 'log' ? (channel === 'email' ? 'Their email' : 'Their number') : channel === 'email' ? 'To: email address' : 'To: phone with country code'} />
            {channel === 'email' && <input className="input" value={f.subject} onChange={set('subject')} placeholder="Subject" />}
            <textarea className="input" rows={4} value={f.body} onChange={set('body')} placeholder={mode === 'log' ? 'Paste what they wrote' : 'Message'} />
          </div>
          {files.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {files.map((x) => (
                <span key={x._id} className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-2 py-0.5 text-[12px]"><Paperclip size={11} />{x.name} <span className="text-neutral-400">{kb(x.size)}</span>
                  <button onClick={() => setFiles((xs) => xs.filter((y) => y._id !== x._id))}><X size={12} /></button></span>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2 mt-2">
            {channel === 'email' && (
              <>
                <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
                <button type="button" className="btn-outline btn-sm" onClick={() => fileRef.current?.click()}><Paperclip size={14} /> Attach</button>
                <span className="text-[11.5px] text-neutral-400">Up to 3 MB each. A PDF sent at Proposal ticks “Proposal emailed”.</span>
              </>
            )}
            <div className="ml-auto flex gap-2">
              {channel === 'whatsapp' && mode === 'send' && (
                <button className="btn-outline btn-sm" disabled={busy || !f.body || !to} onClick={() => send('app')} title="Opens WhatsApp on this device with the message ready, and logs it here"><ExternalLink size={14} /> Open in WhatsApp</button>
              )}
              <button className="btn-dark btn-sm" disabled={busy || !f.body || (mode === 'send' && !to)} onClick={() => send('crm')}>
                {busy ? <Spinner className="!text-white" /> : mode === 'log' ? <><Inbox size={14} /> Save reply</> : <><Send size={14} /> Send</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
