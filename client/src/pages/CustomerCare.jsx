import { Link } from 'react-router-dom';
import { HeartHandshake, CheckCircle2, AlertTriangle, Clock, Info } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { useCompany } from '../context/CompanyContext.jsx';
import { Badge, PageHeader, PageLoader, Empty } from '../components/ui.jsx';
import { ReturningBadge, TIER_STYLE } from '../components/Care.jsx';
import { relative } from '../lib/format.js';

const PATH = { lead: '/leads', deal: '/deals', account: '/accounts', subscription: '/subscriptions' };
const SEVERITY = {
  high: { ring: 'border-l-brand-600', icon: AlertTriangle, iconClass: 'text-brand-600' },
  medium: { ring: 'border-l-amber-500', icon: Clock, iconClass: 'text-amber-600' },
  low: { ring: 'border-l-sky-500', icon: Info, iconClass: 'text-sky-600' },
};

function Queue({ q }) {
  const s = SEVERITY[q.severity] || SEVERITY.low;
  const Icon = q.count ? s.icon : CheckCircle2;
  return (
    <div className={`card border-l-4 ${q.count ? s.ring : 'border-l-emerald-500'} flex flex-col`}>
      <div className="px-4 pt-4 pb-3 flex items-start gap-3">
        <Icon size={18} className={`mt-0.5 shrink-0 ${q.count ? s.iconClass : 'text-emerald-600'}`} />
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[14px] leading-tight">{q.title}</div>
          <div className="text-[12px] text-neutral-500 mt-0.5">{q.hint}</div>
        </div>
        <span className={`text-[22px] font-semibold tabular-nums leading-none ${q.count ? 'text-ink' : 'text-emerald-600'}`}>{q.count}</span>
      </div>
      {q.count > 0 ? (
        <ul className="border-t border-neutral-100 divide-y divide-neutral-100 text-[13px]">
          {q.items.map((it) => (
            <li key={`${it.kind}${it.id}`}>
              <Link to={it.kind === 'subscription' ? PATH.subscription : `${PATH[it.kind]}/${it.id}`} className="flex items-center gap-2 px-4 py-2 hover:bg-neutral-50">
                <span className="min-w-0 flex-1">
                  <span className="font-medium truncate flex items-center gap-1.5">{it.title}{it.returning && q.key !== 'returning' && <ReturningBadge />}</span>
                  <span className="block text-[11.5px] text-neutral-500 truncate">{[it.subtitle, it.owner ? `Owner: ${it.owner}` : 'No owner'].filter(Boolean).join(' · ')}</span>
                </span>
                {it.at && <span className="text-[11.5px] text-neutral-400 shrink-0">{relative(it.at)}</span>}
              </Link>
            </li>
          ))}
          {q.count > q.items.length && <li className="px-4 py-2 text-[12px] text-neutral-400">and {q.count - q.items.length} more</li>}
        </ul>
      ) : (
        <div className="border-t border-neutral-100 px-4 py-2.5 text-[12.5px] text-emerald-700">All clear</div>
      )}
    </div>
  );
}

/** Work queues that make sure no customer is missed, plus customer tiers. */
export default function CustomerCare() {
  const { company } = useCompany();
  const { data, loading } = useFetch('/care');
  if (loading && !data) return <PageLoader />;
  if (!data) return <Empty title="Could not load customer care" />;
  return (
    <div>
      <PageHeader
        kicker={company?.name || 'All companies'}
        title="Customer care"
        subtitle="Nothing slips: new leads answered, every lead has a next step, returning customers first, customers kept in touch."
        actions={<Badge className={data.open ? 'bg-brand-50 text-brand-700 border-brand-100' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}><HeartHandshake size={12} />{data.open ? `${data.open} to act on` : 'All clear'}</Badge>}
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        {data.tiers.map((t) => {
          const style = TIER_STYLE[t.key];
          const Icon = style.icon;
          return (
            <Link key={t.key} to="/accounts" className="card p-3.5 hover:border-neutral-400 transition" title={t.rule}>
              <div className="flex items-center gap-2 text-[12px] text-neutral-500"><Icon size={14} />{t.label}</div>
              <div className="text-[22px] font-semibold mt-1 tabular-nums">{t.count}</div>
              <div className="text-[11px] text-neutral-400 truncate">{t.key === 'prospect' ? t.rule : t.dormant ? `${t.dormant} dormant` : t.rule}</div>
            </Link>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {data.queues.map((q) => <Queue key={q.key} q={q} />)}
      </div>

      <div className="card p-5">
        <div className="kicker mb-3">The rules every company follows</div>
        <ol className="grid md:grid-cols-2 gap-x-8 gap-y-2 text-[13px] text-neutral-700 list-decimal list-inside">
          {data.rules.map((r) => <li key={r.key}>{r.rule}</li>)}
        </ol>
      </div>
    </div>
  );
}
