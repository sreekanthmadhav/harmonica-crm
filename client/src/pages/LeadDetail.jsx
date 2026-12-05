import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Pencil, Trash2, ArrowRightLeft, Mail, Phone, MessageCircle, CheckCircle2, RotateCcw, Copy } from 'lucide-react';
import { useCompany } from '../context/CompanyContext.jsx';
import PersonaCard from '../components/PersonaCard.jsx';
import CompanyDetails from '../components/CompanyDetails.jsx';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import { CallScriptButton } from '../components/CallScripts.jsx';
import { Avatar, Badge, InfoRow, Modal, PageHeader, PageLoader, Section, StatusBadge, Empty } from '../components/ui.jsx';
import Timeline from '../components/Timeline.jsx';
import { leadFields } from '../lib/schemas.js';
import { LEAD_STATUS_STYLE } from '../lib/constants.js';
import { inr, date, titleCase, num } from '../lib/format.js';
import { ScoreBar } from './Leads.jsx';
import { CompanyTag } from '../components/CompanySwitcher.jsx';

export default function LeadDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { can, meta } = useAuth();
  const { byId } = useCompany();
  const { data: lead, loading, reload, error } = useFetch(`/leads/${id}`);
  const [edit, setEdit] = useState(false);
  const [convert, setConvert] = useState(false);
  const [dealName, setDealName] = useState('');
  const [createDeal, setCreateDeal] = useState(true);

  if (loading && !lead) return <PageLoader />;
  if (error || !lead) return <Empty title="Lead not found" hint="It may have been deleted, or it belongs to someone outside your team." />;

  const setStatus = async (status) => {
    await api.patch(`/leads/${id}`, { status });
    toast(`Marked ${titleCase(status)}`);
    reload();
  };
  const doConvert = async () => {
    try {
      const res = await api.post(`/leads/${id}/convert`, { createDeal, dealName: dealName || undefined });
      toast('Lead converted');
      nav(res.deal ? `/deals/${res.deal._id}` : `/accounts/${res.account._id}`);
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  const remove = async () => {
    if (!window.confirm('Delete this lead? This cannot be undone.')) return;
    await api.del(`/leads/${id}`);
    toast('Lead deleted');
    nav('/leads');
  };

  const converted = lead.status === 'converted';
  const firmCo = byId(lead.firm);
  const terms = firmCo?.terms || {};
  const firstStage = firmCo?.pipeline?.[0]?.label || 'the first stage';

  return (
    <div>
      <PageHeader
        back={{ to: '/leads', label: 'Leads' }}
        title={lead.name}
        subtitle={<><CompanyTag company={lead.firm} />{lead.firm && ' · '}{[lead.title, lead.company].filter(Boolean).join(' at ')}</>}
        actions={
          <>
            {can('leads', 'delete') && <button className="btn-ghost" onClick={remove}><Trash2 size={15} /></button>}
            {can('scripts', 'read') && <CallScriptButton lead={lead._id} />}
            {can('leads', 'update') && <button className="btn-outline" onClick={() => setEdit(true)}><Pencil size={15} /> Edit</button>}
            {!converted && can('leads', 'convert') && <button className="btn-primary" onClick={() => { setDealName(`${lead.company || lead.name}: ${lead.useCases?.[0] || 'New deal'}`); setConvert(true); }}><ArrowRightLeft size={15} /> Convert</button>}
          </>
        }
      />

      {!converted && can('leads', 'update') && (
        <div className="card p-1.5 mb-4 flex flex-wrap gap-1">
          {meta.leadStatuses.filter((s) => s !== 'converted').map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`flex-1 min-w-[100px] h-9 rounded-lg text-[13px] font-medium transition ${lead.status === s ? 'bg-ink text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>{titleCase(s)}</button>
          ))}
        </div>
      )}
      {lead.returning && !converted && (
        <div className="card p-4 mb-4 flex items-start gap-3 !bg-red-50 !border-red-200 text-sm text-neutral-800">
          <RotateCcw size={18} className="text-brand-600 mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold text-neutral-900">Returning customer{lead.existingAccount?.name ? `: ${lead.existingAccount.name}` : ''}</div>
            <div className="mt-0.5">{lead.matchReason}. They already know us, so treat this as priority: call within 2 hours, keep the same owner, and quote with their history in mind.</div>
            {lead.existingAccount && <Link className="underline font-medium mt-1 inline-block" to={`/accounts/${lead.existingAccount._id || lead.existingAccount}`}>See what they have bought across the group</Link>}
          </div>
        </div>
      )}
      {lead.duplicateOf && !converted && (
        <div className="card p-4 mb-4 flex items-center gap-3 !bg-amber-50 !border-amber-200 text-sm text-amber-900">
          <Copy size={18} className="text-amber-600 shrink-0" />
          This looks like a repeat enquiry from the same person.
          <Link className="underline font-medium" to={`/leads/${lead.duplicateOf._id || lead.duplicateOf}`}>Open the earlier lead{lead.duplicateOf.firstName ? ` (${lead.duplicateOf.firstName}, ${titleCase(lead.duplicateOf.status || '')})` : ''}</Link>
          and merge the follow-up there.
        </div>
      )}
      {converted && (
        <div className="card p-4 mb-4 flex items-center gap-3 !bg-emerald-50 !border-emerald-200 text-emerald-900 text-sm">
          <CheckCircle2 size={18} className="text-emerald-600" />
          Converted {date(lead.convertedAt)}.
          {lead.convertedAccount && <Link className="underline" to={`/accounts/${lead.convertedAccount}`}>Account</Link>}
          {lead.convertedContact && <Link className="underline" to={`/contacts/${lead.convertedContact}`}>Contact</Link>}
          {lead.convertedDeal && <Link className="underline" to={`/deals/${lead.convertedDeal}`}>Deal</Link>}
        </div>
      )}

      <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
        <div className="space-y-4">
          <Section title="Contact">
            <div className="flex gap-2 mb-3">
              {lead.phone && <a href={`tel:${lead.phone}`} className="btn-outline btn-sm flex-1"><Phone size={14} /> Call</a>}
              {(lead.whatsapp || lead.phone) && <a href={`https://wa.me/${(lead.whatsapp || lead.phone).replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm flex-1"><MessageCircle size={14} /> WhatsApp</a>}
              {lead.email && <a href={`mailto:${lead.email}`} className="btn-outline btn-sm flex-1"><Mail size={14} /> Email</a>}
            </div>
            <InfoRow label="Email">{lead.email}</InfoRow>
            <InfoRow label="Phone">{lead.phone}</InfoRow>
            <InfoRow label="WhatsApp">{lead.whatsapp}</InfoRow>
            <InfoRow label="Location">{[lead.city, lead.state].filter(Boolean).join(', ')}</InfoRow>
            <InfoRow label="Consent">{['email', 'whatsapp'].filter((c) => lead.consent?.[c]).map((c) => <Badge key={c} className="ml-1 bg-emerald-50 text-emerald-700 border-emerald-200">{c}</Badge>)}</InfoRow>
          </Section>
          <Section title="Qualification">
            <InfoRow label="Status"><StatusBadge value={lead.status} styles={LEAD_STATUS_STYLE} /></InfoRow>
            <InfoRow label="Score"><ScoreBar score={lead.score} /></InfoRow>
            <InfoRow label="Source">{meta.sourceLabels?.[lead.source] || titleCase(lead.source)}</InfoRow>
            <InfoRow label="Campaign">{lead.campaign?.name}</InfoRow>
            <InfoRow label="Industry">{lead.industry}</InfoRow>
            {firmCo?.key === 'harmonica' && <InfoRow label="Connected load">{lead.connectedLoadKw ? `${num(lead.connectedLoadKw)} kW` : null}</InfoRow>}
            {firmCo?.key === 'harmonica' && <InfoRow label="Est. devices">{lead.estimatedDevices}</InfoRow>}
            <InfoRow label="Est. value">{lead.estimatedValue ? inr(lead.estimatedValue) : null}</InfoRow>
            <InfoRow label="Next follow-up">{lead.nextFollowUpAt ? date(lead.nextFollowUpAt) : null}</InfoRow>
            <InfoRow label="Owner">{lead.owner && <span className="inline-flex items-center gap-2"><Avatar user={lead.owner} size={20} />{lead.owner.name}</span>}</InfoRow>
            {lead.useCases?.length > 0 && <div className="flex flex-wrap gap-1.5 pt-3">{lead.useCases.map((u) => <Badge key={u}>{u}</Badge>)}</div>}
            {lead.tags?.length > 0 && <div className="flex flex-wrap gap-1.5 pt-2">{lead.tags.map((u) => <Badge key={u} className="bg-brand-50 text-brand-700 border-brand-100">#{u}</Badge>)}</div>}
          </Section>
          {firmCo?.fields?.lead?.length > 0 && <Section title="About this enquiry"><CompanyDetails company={firmCo} kind="lead" details={lead.details} /></Section>}
          <PersonaCard company={firmCo} personaKey={lead.persona} />
          {lead.notes && <Section title="Notes"><p className="text-sm text-neutral-700 whitespace-pre-line">{lead.notes}</p></Section>}
        </div>
        <Timeline kind="lead" id={id} refs={{ lead: id, firm: lead.firm?._id || lead.firm }} to={lead} />
      </div>

      <RecordDrawer open={edit} onClose={() => setEdit(false)} title="Edit lead" endpoint="/leads" fields={leadFields} record={lead} onSaved={reload} />
      <Modal open={convert} onClose={() => setConvert(false)} title="Convert lead" footer={<><button className="btn-outline" onClick={() => setConvert(false)}>Cancel</button><button className="btn-primary" onClick={doConvert}>Convert</button></>}>
        <p className="text-sm text-neutral-600 mb-4">Creates (or links to) the account <b>{lead.company || lead.name}</b> and a contact for <b>{lead.name}</b>. History moves with them.</p>
        <label className="flex items-center gap-2 text-sm mb-3"><input type="checkbox" className="accent-brand-600 h-4 w-4" checked={createDeal} onChange={(e) => setCreateDeal(e.target.checked)} /> Also create a {(terms.deal || 'deal').toLowerCase()} in {firstStage}</label>
        {createDeal && <input className="input" value={dealName} onChange={(e) => setDealName(e.target.value)} placeholder={`${terms.deal || 'Deal'} name`} />}
      </Modal>
    </div>
  );
}
