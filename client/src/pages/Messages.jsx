import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Bot, Megaphone, Mail, MessageCircle, XCircle, ArrowDownLeft } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Badge, Empty, Field, FilterChips, Modal, PageHeader, PageLoader, Pager } from '../components/ui.jsx';
import { MSG_STATUS_STYLE } from '../lib/constants.js';
import { dateTime, relative, titleCase, personName } from '../lib/format.js';

export default function Messages() {
  const { can } = useAuth();
  const { isAll, companies } = useCompany();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [channel, setChannel] = useState('');
  const [page, setPage] = useState(1);
  const [compose, setCompose] = useState(null);
  const { data, loading, reload } = useFetch('/messages', { status, channel, page, limit: 30 });

  const cancel = async (m) => {
    await api.post(`/messages/${m._id}/cancel`);
    toast('Cancelled');
    reload();
  };
  const send = async () => {
    try {
      await api.post('/messages', compose);
      toast('Message sent');
      setCompose(null);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader kicker="Grow" title="Messages" subtitle="Every email and WhatsApp in and out, automated or by hand. Each person's thread is also on their lead and deal. Without live credentials, sends are marked simulated."
        actions={can('messages', 'create') && <button className="btn-primary" onClick={() => setCompose({ channel: 'email', to: '', subject: '', body: '' })}><Send size={15} /> Compose</button>} />
      <div className="flex flex-wrap gap-3 mb-4">
        <FilterChips value={status} onChange={(v) => { setStatus(v); setPage(1); }} allLabel="All statuses" options={['queued', 'sent', 'failed', 'skipped', 'cancelled'].map((s) => ({ value: s, label: titleCase(s) }))} />
        <FilterChips value={channel} onChange={(v) => { setChannel(v); setPage(1); }} allLabel="All channels" options={['email', 'whatsapp', 'sms'].map((s) => ({ value: s, label: titleCase(s) }))} />
      </div>
      <div className="card">
        {loading && !data ? <PageLoader /> : data?.data?.length ? data.data.map((m) => {
          const Icon = m.direction === 'inbound' ? ArrowDownLeft : m.channel === 'email' ? Mail : MessageCircle;
          const who = m.lead ? { to: `/leads/${m.lead._id}`, label: `${personName(m.lead)}${m.lead.company ? ` · ${m.lead.company}` : ''}` } : m.contact ? { to: `/contacts/${m.contact._id}`, label: personName(m.contact) } : null;
          return (
            <div key={m._id} className="flex items-start gap-3 px-4 py-3.5 border-b border-neutral-100 last:border-0">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${m.direction === 'inbound' ? 'bg-emerald-50 text-emerald-600' : 'bg-neutral-100 text-neutral-600'}`}><Icon size={15} /></div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  {who ? <Link to={who.to} className="font-medium hover:underline">{who.label}</Link> : <span className="font-medium">{m.to}</span>}
                  <Badge className={MSG_STATUS_STYLE[m.status]}>{m.status}</Badge>
                  {m.automation && <Badge className="bg-violet-50 text-violet-700 border-violet-200"><Bot size={11} />{m.automation.name}</Badge>}
                  {m.campaign && <Badge className="bg-pink-50 text-pink-700 border-pink-200"><Megaphone size={11} />{m.campaign.name}</Badge>}
                  {m.simulated && <Badge className="bg-neutral-50 text-neutral-400 border-neutral-200">simulated</Badge>}
                </div>
                <div className="text-[13px] mt-0.5 truncate"><span className="font-medium">{m.subject}</span>{m.subject && ' — '}<span className="text-neutral-500">{m.body}</span></div>
                {m.error && <div className="text-[12px] text-brand-700 mt-0.5">{m.error}</div>}
              </div>
              <div className="text-right shrink-0">
                <div className="text-[12px] text-neutral-500" title={dateTime(m.sentAt || m.scheduledAt)}>{m.status === 'queued' ? `Sends ${relative(m.scheduledAt)}` : relative(m.sentAt || m.scheduledAt)}</div>
                <div className="text-[11.5px] text-neutral-400">{titleCase(m.channel)} · {m.to}</div>
                {m.status === 'queued' && can('messages', 'update') && <button className="text-[12px] text-brand-700 hover:underline inline-flex items-center gap-1 mt-1" onClick={() => cancel(m)}><XCircle size={12} /> Cancel</button>}
              </div>
            </div>
          );
        }) : <Empty title="No messages" hint="Automations and campaigns will fill this up." />}
        <Pager page={data?.page || 1} pages={data?.pages || 1} total={data?.total} onPage={setPage} />
      </div>
      <Modal open={Boolean(compose)} onClose={() => setCompose(null)} title="Compose message" width="max-w-lg" footer={<><button className="btn-outline" onClick={() => setCompose(null)}>Cancel</button><button className="btn-primary" disabled={!compose?.to || !compose?.body || (isAll && !compose?.firm)} onClick={send}><Send size={14} /> Send</button></>}>
        {compose && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Channel"><select className="input" value={compose.channel} onChange={(e) => setCompose({ ...compose, channel: e.target.value })}>{['email', 'whatsapp', 'sms'].map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}</select></Field>
              <Field label="To" className="col-span-2"><input className="input" value={compose.to} onChange={(e) => setCompose({ ...compose, to: e.target.value })} placeholder={compose.channel === 'email' ? 'name@company.com' : '+91…'} /></Field>
            </div>
            {isAll && <Field label="From company"><select className="input" value={compose.firm || ''} onChange={(e) => setCompose({ ...compose, firm: e.target.value })}><option value="">Pick a company…</option>{companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>}
            {compose.channel === 'email' && <Field label="Subject"><input className="input" value={compose.subject} onChange={(e) => setCompose({ ...compose, subject: e.target.value })} /></Field>}
            <Field label="Message"><textarea className="input" rows={6} value={compose.body} onChange={(e) => setCompose({ ...compose, body: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
