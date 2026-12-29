import { useAuth } from '../context/AuthContext.jsx';
import ListPage from '../components/ListPage.jsx';
import { leadFields } from '../lib/schemas.js';
import { OwnerCell, StatusBadge, Badge } from '../components/ui.jsx';
import { LEAD_STATUS_STYLE, LEAD_STATUS_LABEL } from '../lib/constants.js';
import { inr, titleCase, relative } from '../lib/format.js';
import { useFetch } from '../api/hooks.js';
import { useCompany } from '../context/CompanyContext.jsx';
import { RotateCcw, Upload } from 'lucide-react';
import { useState } from 'react';
import { ImportPeople } from '../components/ImportPeople.jsx';

export function ReturningBadge() {
  return <Badge className="bg-red-50 text-brand-700 border-red-200 gap-1"><RotateCcw size={11} />Returning</Badge>;
}

export function ScoreBar({ score = 0 }) {
  const color = score >= 70 ? '#16a34a' : score >= 40 ? '#f9a825' : '#a3a3a3';
  return (
    <span className="inline-flex items-center gap-2" title={`Score ${score}`}>
      <span className="h-1.5 w-14 rounded-full bg-neutral-100 overflow-hidden"><span className="block h-full rounded-full" style={{ width: `${score}%`, background: color }} /></span>
      <span className="text-[12px] tabular-nums text-neutral-500">{score}</span>
    </span>
  );
}

export default function Leads() {
  const { meta, can } = useAuth();
  const { data: users } = useFetch(can('users', 'read') ? '/users' : null);
  const { personas, personaName, isAll, company } = useCompany();
  const sources = company?.leadSources?.length ? company.leadSources : meta?.leadSources || [];
  const track = company?.fields?.lead?.find((f) => f.key === 'track');
  const [importing, setImporting] = useState(null);
  return (
    <>
    <ListPage
      extraActions={(reload) => can('leads', 'create') && <button className="btn-outline" onClick={() => setImporting(() => reload)}><Upload size={15} /> Import</button>}
      title={company?.terms?.leads || 'Leads'}
      kicker="Sell"
      subtitle={company ? `Every ${(company.terms?.lead || 'lead').toLowerCase()} for ${company.name}, from every source` : 'Every enquiry across the group, from every source'}
      endpoint="/leads"
      resource="leads"
      createLabel={`New ${(company?.terms?.lead || 'lead').toLowerCase()}`}
      fields={leadFields}
      defaults={{ status: 'new', source: 'website', score: 30, consent: { email: true, whatsapp: false } }}
      linkTo={(r) => `/leads/${r._id}`}
      filters={[
        { key: 'status', label: 'Status', options: (meta?.leadStatuses || []).map((s) => ({ value: s, label: LEAD_STATUS_LABEL[s] || titleCase(s) })) },
        { key: 'source', label: 'Source', options: sources.map((s) => ({ value: s, label: meta?.sourceLabels?.[s] || titleCase(s) })) },
        ...(track ? [{ key: 'details.track', label: track.label, options: track.options }] : []),
        ...(personas.length ? [{ key: 'persona', label: 'Persona', options: personas.filter((p) => p.audience !== 'user').map((p) => ({ value: p.key, label: isAll ? `${p.firmName}: ${p.name}` : p.name })) }] : []),
        { key: 'returning', label: 'Customer', options: [{ value: 'true', label: 'Returning customers' }, { value: 'false', label: 'New contacts' }] },
        { key: 'industry', label: 'Industry', options: meta?.industries || [] },
        ...(users?.data ? [{ key: 'owner', label: 'Owner', options: [{ value: 'me', label: 'Me' }, ...users.data.map((u) => ({ value: u._id, label: u.name }))] }] : []),
      ]}
      columns={[
        { key: 'name', label: 'Name', render: (r) => <div><div className="font-medium flex items-center gap-2">{r.name}{r.returning && <ReturningBadge />}</div><div className="text-[12px] text-neutral-500">{r.title}</div></div>, csv: (r) => r.name },
        { key: 'persona', label: 'Persona', render: (r) => (r.persona ? <span className="text-[13px] text-neutral-700">{personaName(r.firm, r.persona)}</span> : <span className="text-neutral-300">—</span>), csv: (r) => personaName(r.firm, r.persona) },
        { key: 'company', label: 'Company', render: (r) => <div><div>{r.company}</div><div className="text-[12px] text-neutral-500">{[r.industry, r.city].filter(Boolean).join(' · ')}</div></div>, csv: (r) => r.company },
        { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} styles={LEAD_STATUS_STYLE} labels={LEAD_STATUS_LABEL} />, csv: (r) => r.status },
        { key: 'source', label: 'Source', render: (r) => <Badge>{meta?.sourceLabels?.[r.source] || titleCase(r.source)}</Badge>, csv: (r) => r.source },
        { key: 'score', label: 'Score', render: (r) => <ScoreBar score={r.score} />, csv: (r) => r.score },
        { key: 'estimatedValue', label: 'Est. value', className: 'text-right', render: (r) => <span className="tabular-nums">{inr(r.estimatedValue, { compact: true })}</span>, csv: (r) => r.estimatedValue },
        { key: 'nextFollowUpAt', label: 'Follow-up', render: (r) => (r.nextFollowUpAt ? <span className={new Date(r.nextFollowUpAt) < new Date() && r.status !== 'converted' ? 'text-brand-600 font-medium' : 'text-neutral-600'}>{relative(r.nextFollowUpAt)}</span> : <span className="text-neutral-300">—</span>), csv: (r) => r.nextFollowUpAt },
        { key: 'owner', label: 'Owner', render: (r) => <OwnerCell user={r.owner} />, csv: (r) => r.owner?.name },
        { key: 'email', label: 'Email', className: 'hidden', csv: (r) => r.email, render: () => null },
        { key: 'phone', label: 'Phone', className: 'hidden', csv: (r) => r.phone, render: () => null },
      ]}
    />
    {importing && <ImportPeople mode="leads" onClose={() => setImporting(null)} onDone={importing} />}
    </>
  );
}
