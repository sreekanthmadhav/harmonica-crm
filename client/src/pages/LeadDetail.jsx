import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Pencil, Trash2, ArrowRightLeft, Phone, CheckCircle2, RotateCcw, Copy, Building2, User, Check, Ban } from 'lucide-react';
import LogCall from '../components/LogCall.jsx';
import Conversation from '../components/Conversation.jsx';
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
import { LEAD_STATUS_STYLE, LEAD_STATUS_LABEL } from '../lib/constants.js';
import { inr, date, titleCase, num, personName, dateTime } from '../lib/format.js';
import TeamOnRecord from '../components/TeamOnRecord.jsx';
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

  // One click sets the status; a mis-click is undone from the toast, or by clicking the earlier step.
  const setStatus = async (status, { undo = true } = {}) => {
    const before = lead.status;
    if (undo && status === before) return;
    if (status === 'unqualified' && !window.confirm('Close this lead as Not a fit? Its next follow-up is cancelled. You can reopen it later by clicking Contacted.')) return;
    try {
      await api.patch(`/leads/${id}`, { status });
      const label = (s) => LEAD_STATUS_LABEL[s] || titleCase(s);
      toast(undo ? `Marked ${label(status)}` : `Back to ${label(status)}`, 'success', undo ? { action: { label: 'Undo', onClick: () => setStatus(before, { undo: false }) } } : {});
    } catch (err) {
      toast(err.message, 'error');
    }
    reload();
  };
  const openStartDeal = () => {
    if (lead.status !== 'qualified' && !window.confirm(`${lead.name} is not marked Qualified yet. Start a deal anyway?`)) return;
    setDealName(`${lead.company || lead.name}: ${lead.useCases?.[0] || 'New deal'}`);
    setConvert(true);
  };
  const doConvert = async () => {
    try {
      const res = await api.post(`/leads/${id}/convert`, { createDeal, dealName: dealName || undefined });
      toast(res.deal ? 'Deal started at the first stage' : 'Lead closed');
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
          </>
        }
      />

      {!converted && can('leads', 'update') && (
        <div className="card p-1.5 mb-4 flex flex-wrap items-center gap-1">
          {['new', 'contacted', 'qualified'].map((st, i, all) => {
            const at = all.indexOf(lead.status);
            const done = at > i;
            const current = lead.status === st;
            return (
              <button key={st} onClick={() => setStatus(st)} title={current ? 'Current status' : done ? `Set back to ${LEAD_STATUS_LABEL[st]}` : `Mark ${LEAD_STATUS_LABEL[st]}`} className={`flex-1 min-w-[110px] h-9 rounded-lg text-[13px] font-medium flex items-center justify-center gap-1.5 transition ${current ? 'bg-blue-600 text-white' : done ? 'bg-emerald-50 text-emerald-800' : 'text-neutral-600 hover:bg-neutral-100'}`}>
                {done && <Check size={14} />}{LEAD_STATUS_LABEL[st]}
              </button>
            );
          })}
          <button onClick={() => setStatus('unqualified')} className={`h-9 px-3 rounded-lg text-[13px] font-medium flex items-center gap-1.5 ${lead.status === 'unqualified' ? 'bg-neutral-600 text-white' : 'text-neutral-500 hover:bg-neutral-100'}`}><Ban size={14} /> Not a fit</button>
          {can('leads', 'convert') && <button className="btn-primary h-9" onClick={openStartDeal}><ArrowRightLeft size={15} /> Start deal</button>}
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
          Deal started {date(lead.convertedAt)}. Work continues on the deal.
          {lead.convertedAccount && <Link className="underline" to={`/accounts/${lead.convertedAccount}`}>Account</Link>}
          {lead.convertedContact && <Link className="underline" to={`/contacts/${lead.convertedContact}`}>Contact</Link>}
          {lead.convertedDeal && <Link className="underline" to={`/deals/${lead.convertedDeal}`}>Deal</Link>}
        </div>
      )}

      <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
        <div className="space-y-4">
          <Section title="Contact">
            {lead.phone && <a href={`tel:${lead.phone}`} className="btn-outline btn-sm w-full mb-3"><Phone size={14} /> Call {lead.phone}</a>}
            <InfoRow label="Company">{lead.account ? <Link className="inline-flex items-center gap-1 hover:underline" to={`/accounts/${lead.account._id || lead.account}`}><Building2 size={13} />{lead.account.name || lead.company}</Link> : <span className="text-neutral-400">Individual</span>}</InfoRow>
            <InfoRow label="Person">{lead.contact && <Link className="inline-flex items-center gap-1 hover:underline" to={`/contacts/${lead.contact._id || lead.contact}`}><User size={13} />{personName(lead.contact) || lead.name}</Link>}</InfoRow>
            <InfoRow label="Email">{lead.email}</InfoRow>
            <InfoRow label="Phone">{lead.phone}</InfoRow>
            <InfoRow label="WhatsApp">{lead.whatsapp}</InfoRow>
            <InfoRow label="Location">{[lead.city, lead.state].filter(Boolean).join(', ')}</InfoRow>
            <InfoRow label="Consent">{['email', 'whatsapp'].filter((c) => lead.consent?.[c]).map((c) => <Badge key={c} className="ml-1 bg-emerald-50 text-emerald-700 border-emerald-200">{c}</Badge>)}</InfoRow>
          </Section>
          <Section title="Qualification">
            <InfoRow label="Status"><StatusBadge value={lead.status} styles={LEAD_STATUS_STYLE} labels={LEAD_STATUS_LABEL} /></InfoRow>
            <InfoRow label="Score"><ScoreBar score={lead.score} /></InfoRow>
            <InfoRow label="Source">{meta.sourceLabels?.[lead.source] || titleCase(lead.source)}</InfoRow>
            <InfoRow label="Campaign">{lead.campaign?.name}</InfoRow>
            <InfoRow label="Industry">{lead.industry}</InfoRow>
            {firmCo?.key === 'harmonica' && <InfoRow label="Connected load">{lead.connectedLoadKw ? `${num(lead.connectedLoadKw)} kW` : null}</InfoRow>}
            {firmCo?.key === 'harmonica' && <InfoRow label="Est. devices">{lead.estimatedDevices}</InfoRow>}
            <InfoRow label="Est. value">{lead.estimatedValue ? inr(lead.estimatedValue) : null}</InfoRow>
            <InfoRow label="Next follow-up">{lead.nextFollowUpAt ? <span>{dateTime(lead.nextFollowUpAt)}{lead.nextStepBy && <span className="text-indigo-700"> · {lead.nextStepBy.name} calls</span>}</span> : null}</InfoRow>
            {lead.team?.length > 0 && <InfoRow label="Also working on it"><TeamOnRecord record={lead} plain /></InfoRow>}
            <InfoRow label="Owner">{lead.owner && <span className="inline-flex items-center gap-2"><Avatar user={lead.owner} size={20} />{lead.owner.name}</span>}</InfoRow>
            {lead.useCases?.length > 0 && <div className="flex flex-wrap gap-1.5 pt-3">{lead.useCases.map((u) => <Badge key={u}>{u}</Badge>)}</div>}
            {lead.tags?.length > 0 && <div className="flex flex-wrap gap-1.5 pt-2">{lead.tags.map((u) => <Badge key={u} className="bg-brand-50 text-brand-700 border-brand-100">#{u}</Badge>)}</div>}
          </Section>
          {firmCo?.fields?.lead?.length > 0 && <Section title="About this enquiry"><CompanyDetails company={firmCo} kind="lead" details={lead.details} /></Section>}
          <PersonaCard company={firmCo} personaKey={lead.persona} />
          {lead.notes && <Section title="Notes"><p className="text-sm text-neutral-700 whitespace-pre-line">{lead.notes}</p></Section>}
        </div>
        <Timeline kind="lead" id={id} refs={{ lead: id, firm: lead.firm?._id || lead.firm }} to={lead} onChange={reload}
          logCall={converted ? null : (done) => <LogCall key={lead.status} lead={lead} onDone={() => { done(); }} />}
          conversation={<Conversation lead={id} firm={lead.firm?._id || lead.firm} onSent={reload} />} />
      </div>

      <RecordDrawer open={edit} onClose={() => setEdit(false)} title="Edit lead" endpoint="/leads" fields={leadFields} record={lead} onSaved={reload} />
      <Modal open={convert} onClose={() => setConvert(false)} title={`Start ${(terms.deal || 'deal').toLowerCase()}`} footer={<><button className="btn-outline" onClick={() => setConvert(false)}>Cancel</button><button className="btn-primary" onClick={doConvert}>Start {(terms.deal || 'deal').toLowerCase()}</button></>}>
        <p className="text-sm text-neutral-600 mb-4">Puts this enquiry on the pipeline at <b>{firstStage}</b>, for {lead.account?.name ? <b>{lead.account.name}</b> : 'this person'} with <b>{lead.name}</b> as the main contact. Calls, notes and messages move with it.</p>
        <input className="input" value={dealName} onChange={(e) => setDealName(e.target.value)} placeholder={`${terms.deal || 'Deal'} name`} />
      </Modal>
    </div>
  );
}
