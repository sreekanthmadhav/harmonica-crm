import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Pencil, Plus, Trash2, Factory, Zap, Gauge, Fuel, Globe } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import { Avatar, Badge, InfoRow, PageHeader, PageLoader, Section, StatusBadge, Tabs, Empty, Modal, Field } from '../components/ui.jsx';
import Timeline from '../components/Timeline.jsx';
import { TierBadge } from '../components/Care.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { accountFields, contactFields, dealFields, subscriptionFields } from '../lib/schemas.js';
import { ACCOUNT_TYPE_STYLE, STAGE_COLOR, SUB_STATUS_STYLE } from '../lib/constants.js';
import { inr, date, titleCase, num, personName } from '../lib/format.js';

const SITE_FIELDS = [['name', 'Site name', 'text'], ['address', 'Address', 'text'], ['connectedLoadKw', 'Connected load (kW)', 'number'], ['contractDemandKva', 'Contract demand (kVA)', 'number'], ['meters', 'Meters', 'number'], ['transformers', 'Transformers', 'number'], ['dgSets', 'DG sets', 'number'], ['notes', 'Notes', 'text']];

export default function AccountDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { can } = useAuth();
  const { byId } = useCompany();
  const { data: a, loading, reload } = useFetch(`/accounts/${id}`);
  const contacts = useFetch('/contacts', { account: id, limit: 100 });
  const deals = useFetch('/deals', { account: id, limit: 100 });
  const subs = useFetch(can('subscriptions', 'read') ? '/subscriptions' : null, { account: id, limit: 100 });
  const [tab, setTab] = useState('activity');
  const [drawer, setDrawer] = useState(null);
  const [site, setSite] = useState(null);

  if (loading && !a) return <PageLoader />;
  if (!a) return <Empty title="Account not found" />;

  const saveSite = async () => {
    const sites = [...(a.sites || [])];
    if (site._idx != null) sites[site._idx] = site;
    else sites.push(site);
    try {
      await api.patch(`/accounts/${id}`, { sites: sites.map(({ _idx, ...s }) => s) });
      setSite(null);
      reload();
      toast('Site saved');
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  const removeSite = async (idx) => {
    await api.patch(`/accounts/${id}`, { sites: a.sites.filter((_, i) => i !== idx) });
    reload();
  };

  const totalKw = (a.sites || []).reduce((s, x) => s + (x.connectedLoadKw || 0), 0);
  const mrr = (subs.data?.data || []).filter((s) => s.status !== 'cancelled').reduce((s, x) => s + x.mrr, 0);
  const openValue = (deals.data?.data || []).filter((d) => !['won', 'lost'].includes(d.stage)).reduce((s, d) => s + d.firstYearValue, 0);

  return (
    <div>
      <PageHeader back={{ to: '/accounts', label: 'Accounts' }} title={a.name}
        subtitle={<span className="inline-flex items-center gap-2 flex-wrap"><StatusBadge value={a.type} styles={ACCOUNT_TYPE_STYLE} /><TierBadge relationship={a.relationship} />{a.industry}{a.address?.city && ` · ${a.address.city}`}</span>}
        actions={<>
          {can('deals', 'create') && <button className="btn-outline" onClick={() => setDrawer('deal')}><Plus size={15} /> Deal</button>}
          {can('accounts', 'update') && <button className="btn-outline" onClick={() => setDrawer('account')}><Pencil size={15} /> Edit</button>}
          {can('accounts', 'delete') && <button className="btn-ghost" onClick={async () => { if (window.confirm('Delete account?')) { await api.del(`/accounts/${id}`); nav('/accounts'); } }}><Trash2 size={15} /></button>}
        </>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {[[Factory, 'Sites', num(a.sites?.length || 0)], [Zap, 'Connected load', totalKw ? `${num(totalKw)} kW` : '—'], [Gauge, 'Open pipeline', inr(openValue, { compact: true })], [Globe, 'MRR', inr(mrr, { compact: true })]].map(([Icon, l, v]) => (
          <div key={l} className="card p-4 flex items-center gap-3"><div className="h-9 w-9 rounded-lg bg-neutral-100 flex items-center justify-center"><Icon size={17} className="text-brand-600" /></div><div><div className="text-[12px] text-neutral-500">{l}</div><div className="text-lg font-semibold">{v}</div></div></div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
        <div className="space-y-4">
          <Section title="Relationship with the group">
            <InfoRow label="Tier"><TierBadge relationship={a.relationship} showProspect /></InfoRow>
            <InfoRow label="Won deals">{num(a.relationship?.wonDeals || 0)}</InfoRow>
            <InfoRow label="Lifetime value">{a.relationship?.lifetimeValue ? inr(a.relationship.lifetimeValue) : '—'}</InfoRow>
            <InfoRow label="Buys from">{(a.relationship?.firms || []).map((f) => byId(f)?.shortName || byId(f)?.name).filter(Boolean).join(', ') || '—'}</InfoRow>
            <InfoRow label="Customer since">{a.relationship?.firstWonAt && date(a.relationship.firstWonAt)}</InfoRow>
            <InfoRow label="Last contact">{a.relationship?.lastTouchAt && date(a.relationship.lastTouchAt)}</InfoRow>
          </Section>
          <Section title="Company">
            <InfoRow label="Website">{a.website && <a className="text-brand-700 hover:underline" href={a.website.startsWith('http') ? a.website : `https://${a.website}`} target="_blank" rel="noreferrer">{a.website}</a>}</InfoRow>
            <InfoRow label="Phone">{a.phone}</InfoRow>
            <InfoRow label="Email">{a.email}</InfoRow>
            <InfoRow label="GSTIN">{a.gstin}</InfoRow>
            <InfoRow label="Employees">{a.employees && num(a.employees)}</InfoRow>
            <InfoRow label="Energy spend / yr">{a.annualEnergySpend && inr(a.annualEnergySpend)}</InfoRow>
            <InfoRow label="Address">{[a.address?.line1, a.address?.city, a.address?.state, a.address?.pincode].filter(Boolean).join(', ')}</InfoRow>
            <InfoRow label="Health">{titleCase(a.health)}</InfoRow>
            <InfoRow label="Owner">{a.owner && <span className="inline-flex items-center gap-2"><Avatar user={a.owner} size={20} />{a.owner.name}</span>}</InfoRow>
            {a.notes && <p className="text-sm text-neutral-600 mt-3 whitespace-pre-line">{a.notes}</p>}
          </Section>
          <Section title="Sites" action={can('accounts', 'update') && <button className="btn-ghost btn-sm" onClick={() => setSite({ name: '' })}><Plus size={14} /> Add</button>} bodyClass="p-3">
            {a.sites?.length ? a.sites.map((s, i) => (
              <div key={s._id || i} className="rounded-lg border border-neutral-200 p-3 mb-2 last:mb-0 group">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-sm">{s.name}</div>
                  {can('accounts', 'update') && <div className="opacity-0 group-hover:opacity-100 flex gap-1"><button className="p-1 hover:bg-neutral-100 rounded" onClick={() => setSite({ ...s, _idx: i })}><Pencil size={13} /></button><button className="p-1 hover:bg-neutral-100 rounded" onClick={() => removeSite(i)}><Trash2 size={13} /></button></div>}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {s.connectedLoadKw && <Badge><Zap size={11} />{num(s.connectedLoadKw)} kW</Badge>}
                  {s.contractDemandKva && <Badge>{num(s.contractDemandKva)} kVA CD</Badge>}
                  {s.meters && <Badge>{s.meters} meters</Badge>}
                  {s.transformers && <Badge>{s.transformers} DTs</Badge>}
                  {s.dgSets && <Badge><Fuel size={11} />{s.dgSets} DG</Badge>}
                </div>
              </div>
            )) : <div className="text-sm text-neutral-400 px-2 py-3">No sites yet. Add the plants, buildings or substations you will monitor.</div>}
          </Section>
        </div>

        <div>
          <Tabs value={tab} onChange={setTab} tabs={[
            { value: 'activity', label: 'Activity' },
            { value: 'contacts', label: 'Contacts', count: contacts.data?.total },
            { value: 'deals', label: 'Deals', count: deals.data?.total },
            ...(can('subscriptions', 'read') ? [{ value: 'subs', label: 'Subscriptions', count: subs.data?.total }] : []),
          ]} />
          {tab === 'activity' && <Timeline kind="account" id={id} refs={{ account: id }} to={contacts.data?.data?.[0] || a} />}
          {tab === 'contacts' && (
            <div className="card">
              <div className="flex justify-end p-3 border-b border-neutral-100">{can('contacts', 'create') && <button className="btn-outline btn-sm" onClick={() => setDrawer('contact')}><Plus size={14} /> Contact</button>}</div>
              {contacts.data?.data?.map((c) => (
                <Link key={c._id} to={`/contacts/${c._id}`} className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <Avatar user={{ name: personName(c), avatarColor: '#525252' }} size={32} />
                  <div className="flex-1 min-w-0"><div className="font-medium text-sm">{personName(c)}</div><div className="text-[12px] text-neutral-500">{c.title}</div></div>
                  <Badge>{titleCase(c.decisionRole)}</Badge>
                  <span className="text-[12px] text-neutral-500 hidden md:block w-56 truncate text-right">{c.email}</span>
                </Link>
              ))}
              {!contacts.data?.data?.length && <Empty title="No contacts" />}
            </div>
          )}
          {tab === 'deals' && (
            <div className="card">
              {deals.data?.data?.map((d) => (
                <Link key={d._id} to={`/deals/${d._id}`} className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: STAGE_COLOR[d.stage] }} />
                  <div className="flex-1 min-w-0"><div className="font-medium text-sm truncate">{d.name}</div><div className="text-[12px] text-neutral-500">{titleCase(d.stage)} · close {date(d.expectedCloseDate)}</div></div>
                  <div className="text-right"><div className="text-sm font-semibold">{inr(d.firstYearValue, { compact: true })}</div><div className="text-[12px] text-neutral-500">MRR {inr(d.mrr, { compact: true })}</div></div>
                </Link>
              ))}
              {!deals.data?.data?.length && <Empty title="No deals" />}
            </div>
          )}
          {tab === 'subs' && (
            <div className="card">
              <div className="flex justify-end p-3 border-b border-neutral-100">{can('subscriptions', 'create') && <button className="btn-outline btn-sm" onClick={() => setDrawer('sub')}><Plus size={14} /> Subscription</button>}</div>
              {subs.data?.data?.map((s) => (
                <div key={s._id} className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100 last:border-0">
                  <div className="flex-1 min-w-0"><div className="font-medium text-sm">{s.planName}</div><div className="text-[12px] text-neutral-500">{s.devices} devices · renews {date(s.renewalDate)}</div></div>
                  <Badge className={SUB_STATUS_STYLE[s.status]}>{titleCase(s.status)}</Badge>
                  <div className="text-sm font-semibold w-24 text-right">{inr(s.mrr)}/mo</div>
                </div>
              ))}
              {!subs.data?.data?.length && <Empty title="No subscriptions" />}
            </div>
          )}
        </div>
      </div>

      <RecordDrawer open={drawer === 'account'} onClose={() => setDrawer(null)} title="Edit account" endpoint="/accounts" fields={accountFields} record={a} onSaved={reload} />
      <RecordDrawer open={drawer === 'contact'} onClose={() => setDrawer(null)} title="New contact" endpoint="/contacts" fields={contactFields} defaults={{ account: id, consent: { email: true } }} onSaved={() => contacts.reload()} />
      <RecordDrawer open={drawer === 'deal'} onClose={() => setDrawer(null)} title="New deal" endpoint="/deals" fields={dealFields} defaults={{ account: id, name: `${a.name}: `, stage: 'discovery' }} onSaved={(d) => nav(`/deals/${d._id}`)} />
      <RecordDrawer open={drawer === 'sub'} onClose={() => setDrawer(null)} title="New subscription" endpoint="/subscriptions" fields={subscriptionFields} defaults={{ account: id, status: 'active', billingCycle: 'yearly', autoRenew: true }} onSaved={() => subs.reload()} />

      <Modal open={Boolean(site)} onClose={() => setSite(null)} title={site?._idx != null ? 'Edit site' : 'Add site'} footer={<><button className="btn-outline" onClick={() => setSite(null)}>Cancel</button><button className="btn-primary" disabled={!site?.name} onClick={saveSite}>Save</button></>}>
        <div className="grid grid-cols-2 gap-3">
          {SITE_FIELDS.map(([k, l, t]) => (
            <Field key={k} label={l} className={['name', 'address', 'notes'].includes(k) ? 'col-span-2' : ''}>
              <input className="input" type={t} value={site?.[k] ?? ''} onChange={(e) => setSite((s) => ({ ...s, [k]: t === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value }))} />
            </Field>
          ))}
        </div>
      </Modal>
    </div>
  );
}
