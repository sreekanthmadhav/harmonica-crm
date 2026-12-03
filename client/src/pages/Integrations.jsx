import { useState } from 'react';
import { Mail, MessageCircle, Linkedin, Facebook, Instagram, Smartphone, ExternalLink, Send, Webhook } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Badge, PageHeader, PageLoader, Modal, Field } from '../components/ui.jsx';

const ICON = { email: Mail, whatsapp: MessageCircle, linkedin: Linkedin, facebook: Facebook, instagram: Instagram, sms: Smartphone };

export default function Integrations() {
  const { can } = useAuth();
  const toast = useToast();
  const { data, loading } = useFetch('/integrations');
  const [test, setTest] = useState(null);
  if (loading && !data) return <PageLoader />;
  const runTest = async () => {
    try {
      const res = await api.post('/integrations/test', test);
      toast(res.simulated ? 'Recorded in simulated mode (no credentials yet)' : 'Test message sent');
      setTest(null);
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <div>
      <PageHeader kicker="Admin" title="Integrations" subtitle="Channel adapters used by automations, campaigns and the composer. Add credentials in the server .env to switch from simulated to live." />
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {data.map((i) => {
          const Icon = ICON[i.channel] || Send;
          return (
            <div key={i.key} className="card p-5 flex flex-col">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-neutral-100 flex items-center justify-center"><Icon size={19} /></div>
                <div className="flex-1"><div className="font-semibold">{i.label}</div><div className="text-[12px] text-neutral-500">{i.canPublish ? 'Publishes posts' : 'Sends direct messages'}</div></div>
                {i.configured ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Live</Badge> : <Badge className="bg-amber-50 text-amber-700 border-amber-200">Simulated</Badge>}
              </div>
              <div className="mt-4 text-[12px] text-neutral-500">Environment variables</div>
              <div className="flex flex-wrap gap-1 mt-1.5 flex-1 content-start">{i.requiredEnv.map((e) => <code key={e} className="text-[11px] bg-neutral-100 rounded px-1.5 py-0.5">{e}</code>)}</div>
              <div className="flex gap-2 mt-4">
                {i.docs && <a href={i.docs} target="_blank" rel="noreferrer" className="btn-outline btn-sm flex-1"><ExternalLink size={13} /> Docs</a>}
                {i.canSend && can('integrations', 'update') && <button className="btn-dark btn-sm flex-1" onClick={() => setTest({ channel: i.channel, to: '' })}><Send size={13} /> Send test</button>}
              </div>
            </div>
          );
        })}
        <div className="card p-5 !border-dashed">
          <div className="flex items-center gap-3"><div className="h-10 w-10 rounded-lg bg-brand-50 flex items-center justify-center"><Webhook size={19} className="text-brand-700" /></div><div className="font-semibold">Inbound replies webhook</div></div>
          <p className="text-[13px] text-neutral-600 mt-3">Point WhatsApp / email-parse / SMS providers at <code className="text-[11.5px] bg-neutral-100 rounded px-1">POST /api/integrations/webhooks/:channel?token=…</code>. A reply is logged on the lead or contact and stops their pending automated follow-ups.</p>
        </div>
      </div>
      <Modal open={Boolean(test)} onClose={() => setTest(null)} title="Send a test message" footer={<><button className="btn-outline" onClick={() => setTest(null)}>Cancel</button><button className="btn-primary" disabled={!test?.to} onClick={runTest}>Send</button></>}>
        <Field label={test?.channel === 'email' ? 'Email address' : 'Phone number with country code'}><input className="input" value={test?.to || ''} onChange={(e) => setTest({ ...test, to: e.target.value })} /></Field>
      </Modal>
    </div>
  );
}
