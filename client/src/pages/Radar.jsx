import { Link } from 'react-router-dom';
import { Radar as RadarIcon, RotateCcw, UserX, PhoneOff, CalendarX, Hourglass, Clock, BellRing, Moon, CheckCircle2, AlertTriangle, AlertOctagon, Info, Sparkles, MessageSquareOff, ShieldCheck, Forward, UserRoundX } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { PageHeader, PageLoader, Avatar, Badge, TierBadge } from '../components/ui.jsx';
import { CompanyTag } from '../components/CompanySwitcher.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { inr, relative } from '../lib/format.js';

const ICON = { returning: RotateCcw, unassigned: UserX, untouched: PhoneOff, no_followup: CalendarX, overdue_deals: Clock, stale_deals: Hourglass, renewals: BellRing, quiet_customers: Moon, stale_leads: MessageSquareOff, cross_sell: Sparkles, handoffs_late: Forward, inactive_people: UserRoundX };
// Status colours always travel with an icon and a word, never colour alone.
const SEVERITY = {
  critical: { label: 'Act now', icon: AlertOctagon, cls: 'bg-red-50 text-red-700 border-red-200', bar: '#b91c1c' },
  serious: { label: 'Today', icon: AlertTriangle, cls: 'bg-orange-50 text-orange-700 border-orange-200', bar: '#c2410c' },
  warning: { label: 'This week', icon: Info, cls: 'bg-amber-50 text-amber-800 border-amber-200', bar: '#b45309' },
  info: { label: 'Opportunity', icon: Sparkles, cls: 'bg-sky-50 text-sky-700 border-sky-200', bar: '#0369a1' },
};
const LINK = { lead: (i) => `/leads/${i.id}`, deal: (i) => `/deals/${i.id}`, account: (i) => `/accounts/${i.id}`, subscription: (i) => (i.accountId ? `/accounts/${i.accountId}` : '/subscriptions'), person: () => '/team-check' };

function Item({ item, showCompany }) {
  return (
    <Link to={LINK[item.kind](item)} className="flex items-center gap-3 px-4 py-2.5 border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
      <div className="flex-1 min-w-0">
        <div className="text-[13.5px] font-medium truncate flex items-center gap-2">{item.title}{item.tier && item.tier !== 'customer' && <TierBadge tier={item.tier} />}</div>
        <div className="text-[12px] text-neutral-500 truncate flex items-center gap-1.5">
          {showCompany && item.firm && <><CompanyTag company={item.firm} /><span>·</span></>}
          {[item.subtitle, item.why].filter(Boolean).join(' · ')}
        </div>
      </div>
      {item.value ? <span className="text-[12.5px] tabular-nums text-neutral-600">{inr(item.value, { compact: true })}</span> : null}
      {item.at && <span className="text-[12px] text-neutral-500 w-20 text-right">{relative(item.at)}</span>}
      {item.owner ? <Avatar user={item.owner} size={22} /> : <Badge className="bg-white text-neutral-500 border-dashed border-neutral-300">No owner</Badge>}
    </Link>
  );
}

export default function Radar({ embedded = false }) {
  const { data, loading } = useFetch('/attention');
  const { isAll } = useCompany();
  if (loading && !data) return <PageLoader />;
  const sections = data?.sections || [];
  const open = sections.filter((s) => s.count);
  const clear = sections.filter((s) => !s.count);
  return (
    <div>
      {!embedded && <PageHeader kicker="Sell" title="Needs attention" subtitle="Everything that is slipping, in one place, so no customer is missed. Returning customers come first." />}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        {sections.map((s) => {
          const Icon = ICON[s.key] || RadarIcon;
          return (
            <a key={s.key} href={`#${s.key}`} className={`card p-3.5 flex items-center gap-3 hover:border-neutral-300 ${s.count ? '' : 'opacity-60'}`}>
              <span className="h-9 w-9 rounded-lg grid place-items-center bg-neutral-100 shrink-0"><Icon size={17} className={s.count ? 'text-brand-600' : 'text-neutral-400'} /></span>
              <div className="min-w-0"><div className="text-xl font-semibold tabular-nums leading-6">{s.count}</div><div className="text-[12px] text-neutral-500 truncate">{s.title}</div></div>
            </a>
          );
        })}
      </div>

      {!open.length && (
        <div className="card p-8 text-center text-neutral-600"><CheckCircle2 className="mx-auto mb-2 text-emerald-600" />Nothing is slipping. Every lead has an owner and a next step.</div>
      )}

      <div className="space-y-4">
        {open.map((s) => {
          const sev = SEVERITY[s.severity];
          const Icon = ICON[s.key] || RadarIcon;
          return (
            <section id={s.key} key={s.key} className="card overflow-hidden scroll-mt-20">
              <header className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100" style={{ boxShadow: `inset 3px 0 0 ${sev.bar}` }}>
                <Icon size={17} className="text-neutral-700" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[14.5px]">{s.title} <span className="text-neutral-400 font-normal tabular-nums">{s.count}</span></div>
                  <div className="text-[12.5px] text-neutral-500">{s.hint}</div>
                </div>
                <Badge className={sev.cls}><sev.icon size={11} />{sev.label}</Badge>
              </header>
              <div>{s.items.map((i) => <Item key={`${i.kind}${i.id}`} item={i} showCompany={isAll} />)}</div>
              {s.count > s.items.length && <div className="px-4 py-2 text-[12px] text-neutral-500 bg-neutral-50">Showing {s.items.length} of {s.count}</div>}
            </section>
          );
        })}
      </div>

      {data?.careRules?.length > 0 && (
        <div className="card p-5 mt-6">
          <div className="font-semibold text-[14px] mb-2 flex items-center gap-2"><ShieldCheck size={16} className="text-brand-600" />Our care rules, for every company</div>
          <ol className="list-decimal pl-5 text-[13px] text-neutral-700 space-y-1">{data.careRules.map((r) => <li key={r.key}>{r.rule}</li>)}</ol>
        </div>
      )}

      {clear.length > 0 && open.length > 0 && (
        <p className="text-[12.5px] text-neutral-500 mt-4 flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-600" />All clear: {clear.map((s) => s.title.toLowerCase()).join(', ')}.</p>
      )}
    </div>
  );
}
