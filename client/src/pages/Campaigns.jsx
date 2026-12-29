import { useState } from 'react';
import { Plus, Rocket, Mail, MessageCircle, Linkedin, Facebook, Instagram, CalendarDays, Users, Pencil } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import { Badge, Empty, PageHeader, PageLoader, FilterChips, Modal } from '../components/ui.jsx';
import { campaignFields } from '../lib/schemas.js';
import { CAMPAIGN_STATUS_STYLE } from '../lib/constants.js';
import { inr, num, date, titleCase } from '../lib/format.js';

const CH_ICON = { email: Mail, whatsapp: MessageCircle, linkedin: Linkedin, facebook: Facebook, instagram: Instagram };

function Funnel({ m }) {
  const steps = [['Reach', m.sent], ['Opened', m.opened], ['Clicked', m.clicked], ['Replied', m.replied], ['Leads', m.leads]];
  const max = Math.max(...steps.map((s) => s[1] || 0), 1);
  return (
    <div className="space-y-1.5">
      {steps.map(([l, v]) => (
        <div key={l} className="flex items-center gap-2 text-[12px]">
          <span className="w-14 text-neutral-500">{l}</span>
          <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden"><div className="h-full rounded-full bg-ink" style={{ width: `${((v || 0) / max) * 100}%` }} /></div>
          <span className="w-12 text-right tabular-nums font-medium">{num(v || 0)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Campaigns() {
  const { can } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null);
  const [launch, setLaunch] = useState(null);
  const { data, loading, reload } = useFetch('/campaigns', { status, limit: 100 });
  const audience = useFetch(launch ? `/campaigns/${launch._id}/audience` : null);
  const results = useFetch('/campaigns/results');

  const doLaunch = async () => {
    try {
      const res = await api.post(`/campaigns/${launch._id}/launch`);
      toast(res.published ? `Published${res.published.simulated ? ' (simulated)' : ''}` : `Queued ${res.queued} messages, skipped ${res.skipped} without consent or address`);
      setLaunch(null);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const rows = data?.data || [];
  return (
    <div>
      <PageHeader kicker="Grow" title="Campaigns" subtitle="Email, WhatsApp, social posts, expos and webinars, judged by the deals they bring in"
        actions={can('campaigns', 'create') && <button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> New campaign</button>} />
      <div className="mb-4"><FilterChips value={status} onChange={setStatus} options={['draft', 'scheduled', 'running', 'completed', 'paused'].map((s) => ({ value: s, label: titleCase(s) }))} /></div>
      {loading && !data ? <PageLoader /> : rows.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((c) => {
            const Icon = CH_ICON[c.channel] || Users;
            const launchable = ['draft', 'scheduled', 'paused'].includes(c.status) && ['email', 'whatsapp', 'sms', 'linkedin', 'facebook', 'instagram'].includes(c.channel);
            return (
              <div key={c._id} className="card p-5 flex flex-col">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-ink flex items-center justify-center shrink-0"><Icon size={18} className="text-white" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-snug">{c.name}</div>
                    <div className="text-[12px] text-neutral-500 mt-0.5">{titleCase(c.type)} · {titleCase(c.channel)}</div>
                  </div>
                  <Badge className={CAMPAIGN_STATUS_STYLE[c.status]}>{titleCase(c.status)}</Badge>
                </div>
                {c.objective && <div className="text-[13px] text-neutral-600 mt-3">{c.objective}</div>}
                <div className="flex items-center gap-3 text-[12px] text-neutral-500 mt-3"><CalendarDays size={13} />{date(c.startDate, { day: 'numeric', month: 'short' })} – {date(c.endDate, { day: 'numeric', month: 'short' })}</div>
                <div className="mt-4 flex-1"><Funnel m={c.metrics} /></div>
                <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-neutral-100 text-center">
                  <div><div className="text-[11px] text-neutral-500">Leads</div><div className="text-sm font-semibold">{results.data?.[c._id]?.leads ?? 0}</div></div>
                  <div><div className="text-[11px] text-neutral-500">Deals started</div><div className="text-sm font-semibold">{results.data?.[c._id]?.deals ?? 0}</div></div>
                  <div><div className="text-[11px] text-neutral-500">Won</div><div className="text-sm font-semibold text-emerald-700">{results.data?.[c._id]?.won ?? 0}{results.data?.[c._id]?.wonValue ? <span className="block text-[11px] font-normal">{inr(results.data[c._id].wonValue, { compact: true })}</span> : null}</div></div>
                  <div><div className="text-[11px] text-neutral-500">Cost / won</div><div className="text-sm font-semibold text-brand-700">{results.data?.[c._id]?.won ? inr(c.spend / results.data[c._id].won, { compact: true }) : '—'}</div></div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                  <div><div className="text-[11px] text-neutral-500">Budget</div><div className="text-sm font-semibold">{inr(c.budget, { compact: true })}</div></div>
                  <div><div className="text-[11px] text-neutral-500">Spent</div><div className="text-sm font-semibold">{inr(c.spend, { compact: true })}</div></div>
                  <div><div className="text-[11px] text-neutral-500">Cost / lead</div><div className="text-sm font-semibold text-brand-700">{c.metrics.leads ? inr(c.spend / c.metrics.leads, { compact: true }) : '—'}</div></div>
                </div>
                {can('campaigns', 'update') && (
                  <div className="flex gap-2 mt-4">
                    <button className="btn-outline btn-sm flex-1" onClick={() => setEditing(c)}><Pencil size={13} /> Edit</button>
                    {launchable && <button className="btn-primary btn-sm flex-1" onClick={() => setLaunch(c)}><Rocket size={13} /> Launch</button>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : <div className="card"><Empty title="No campaigns" hint="Plan an email offer, WhatsApp broadcast or LinkedIn series." /></div>}

      <RecordDrawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? 'Edit campaign' : 'New campaign'} endpoint="/campaigns" fields={campaignFields} record={editing?._id ? editing : null} defaults={{ type: 'email_blast', channel: 'email', status: 'draft' }} onSaved={reload} />
      <Modal open={Boolean(launch)} onClose={() => setLaunch(null)} title={`Launch “${launch?.name}”`} footer={<><button className="btn-outline" onClick={() => setLaunch(null)}>Cancel</button><button className="btn-primary" onClick={doLaunch}><Rocket size={14} /> Launch now</button></>}>
        {['linkedin', 'facebook', 'instagram'].includes(launch?.channel) ? (
          <p className="text-sm text-neutral-600">This publishes one post to the {titleCase(launch?.channel)} page through its integration. If the integration is not connected yet, the post is recorded as simulated.</p>
        ) : (
          <p className="text-sm text-neutral-600">This queues one {launch?.channel} message for each matching lead: <b>{audience.data?.count ?? '…'}</b> leads in the audience. Leads without {launch?.channel} consent or an address are skipped.</p>
        )}
        {launch?.content?.body && <div className="mt-3 rounded-lg bg-neutral-50 border border-neutral-200 p-3 text-[13px] whitespace-pre-line text-neutral-700 max-h-48 overflow-auto">{launch.content.body}</div>}
      </Modal>
    </div>
  );
}
