import { useState } from 'react';
import { UserRound, ChevronDown } from 'lucide-react';
import { Section, Badge } from './ui.jsx';

function List({ title, items }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1">{title}</div>
      <ul className="text-[13px] text-neutral-700 space-y-0.5 list-disc pl-4">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

/** The persona playbook next to a lead or deal: who this is, what hurts, what to offer, what to ask. */
export default function PersonaCard({ company, personaKey }) {
  const [open, setOpen] = useState(false);
  if (!company) return null;
  const p = company.profile?.personas?.find((x) => x.key === personaKey);
  const questions = company.profile?.qualification || [];
  if (!p && !questions.length) return null;
  return (
    <Section title={p ? 'Persona playbook' : 'Qualify this lead'}>
      {p ? (
        <>
          <div className="flex items-start gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-neutral-900 text-white grid place-items-center shrink-0"><UserRound size={16} /></span>
            <div>
              <div className="font-semibold text-[14px]">{p.name}</div>
              <div className="text-[12px] text-neutral-500">{[p.role, p.segment].filter(Boolean).join(' · ')}</div>
            </div>
          </div>
          {p.description && <p className="text-[13px] text-neutral-700 mt-2.5">{p.description}</p>}
          {p.offer && <div className="mt-3 rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-[13px]"><span className="font-semibold text-brand-700">Lead with: </span>{p.offer}</div>}
          {p.firstStep && <div className="mt-2 text-[13px]"><span className="font-semibold">First step: </span>{p.firstStep}</div>}
          <List title="What hurts" items={p.pains} />
          <List title="Buying triggers" items={p.triggers} />
          <List title="Expect these objections" items={p.objections} />
          {p.channels?.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">{p.channels.map((c) => <Badge key={c}>{c}</Badge>)}</div>}
        </>
      ) : (
        <p className="text-[13px] text-neutral-500">Pick a customer persona on this record to see the playbook.</p>
      )}
      {questions.length > 0 && (
        <div className="mt-3 border-t border-neutral-100 pt-2">
          <button className="flex w-full items-center justify-between text-[12px] font-semibold uppercase tracking-wide text-neutral-500 py-1" onClick={() => setOpen((o) => !o)}>
            Qualification questions <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
          </button>
          {open && <ol className="text-[13px] text-neutral-700 space-y-1 list-decimal pl-4 mt-1">{questions.map((q) => <li key={q}>{q}</li>)}</ol>}
        </div>
      )}
    </Section>
  );
}
