import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { IndianRupee, Target, Repeat, Users2, Cpu, Clock, Trophy, AlertTriangle, Megaphone, ArrowRight } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Kpi } from '../components/Kpi.jsx';
import { Avatar, Badge, Empty, PageHeader, PageLoader, Section, FilterChips } from '../components/ui.jsx';
import { inr, num, date, relative, titleCase, pctChange, personName } from '../lib/format.js';
import { stageColor, SUB_STATUS_STYLE } from '../lib/constants.js';
import { useCompany } from '../context/CompanyContext.jsx';
import { ACTIVITY_ICON } from '../components/Timeline.jsx';

const axis = { fontSize: 11, fill: '#737373' };

function ChartTip({ active, payload, label, money = true }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-ink text-white rounded-lg px-3 py-2 text-[12px] shadow-pop">
      <div className="text-neutral-400 mb-0.5">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.payload.fill }} />
          <span>{p.name}: <b>{money ? inr(p.value) : num(p.value)}</b></span>
        </div>
      ))}
    </div>
  );
}

function BarList({ rows, valueKey, labelKey, format = num, color = '#111' }) {
  const max = Math.max(...rows.map((r) => r[valueKey]), 1);
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r[labelKey]} className="group" title={`${titleCase(r[labelKey])}: ${format(r[valueKey])}`}>
          <div className="flex justify-between text-[13px] mb-1">
            <span className="text-neutral-700">{titleCase(r[labelKey])}</span>
            <span className="font-medium tabular-nums">{format(r[valueKey])}{r.converted != null && <span className="text-neutral-400 font-normal"> · {r.converted} won</span>}</span>
          </div>
          <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
            <div className="h-full rounded-full transition-all group-hover:opacity-80" style={{ width: `${(r[valueKey] / max) * 100}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user, session, can } = useAuth();
  const { company } = useCompany();
  const scope = session?.role?.scope;
  const [mine, setMine] = useState('');
  const { data, loading } = useFetch('/dashboard', { owner: mine });
  const radar = useFetch('/attention');
  if (loading && !data) return <PageLoader />;
  if (!data) return <Empty title="Could not load the dashboard" />;
  const k = data.kpis;
  const hour = new Date().getHours();

  return (
    <div>
      <PageHeader
        kicker={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, ${user.name.split(' ')[0]}`}
        subtitle={`${company ? company.name : 'All companies'} · ${scope === 'all' ? 'everyone' : scope === 'team' ? 'you and your team' : 'your pipeline'}`}
        actions={scope !== 'own' && <FilterChips value={mine} onChange={setMine} allLabel={scope === 'team' ? 'My team' : 'Everyone'} options={[{ value: 'me', label: 'Only mine' }]} />}
      />

      <RadarStrip radar={radar.data} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi accent label="Open pipeline (first-year value)" value={inr(k.openPipeline, { compact: true })} sub={`${k.openDeals} open deals · weighted ${inr(k.weightedPipeline, { compact: true })}`} icon={Target} />
        <Kpi label="Won this month" value={inr(k.wonThisMonth, { compact: true })} delta={pctChange(k.wonThisMonth, k.wonLastMonth)} sub={`${k.wonDealsThisMonth} deals · last month ${inr(k.wonLastMonth, { compact: true })}`} icon={IndianRupee} />
        <Kpi label="Recurring revenue (MRR)" value={inr(k.mrr, { compact: true })} sub={`ARR ${inr(k.arr, { compact: true })}${k.pastDueMrr ? ` · ${inr(k.pastDueMrr, { compact: true })} past due` : ''}`} icon={Repeat} />
        <Kpi label="New leads this month" value={num(k.newLeads)} delta={pctChange(k.newLeads, k.newLeadsLastMonth)} sub={`${k.leadConversionRate}% of all leads converted`} icon={Users2} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        <Kpi label="Units on subscription" value={num(k.devicesUnderSubscription)} sub="Devices, seats & sites billed" icon={Cpu} />
        <Kpi label="Win rate (90 days)" value={`${k.winRate}%`} sub="Won ÷ (won + lost)" icon={Trophy} />
        <Kpi label="Overdue follow-ups" value={num(k.overdueTasks)} sub={k.overdueTasks ? 'Need attention today' : 'All caught up'} icon={Clock} />
        <Kpi label="Renewals in 60 days" value={num(data.renewals.length)} sub={inr(data.renewals.reduce((a, r) => a + r.mrr * 12, 0), { compact: true }) + ' ARR at stake'} icon={AlertTriangle} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-4">
        <Section title={data.groupedBy === 'company' ? 'Open pipeline by company' : 'Open pipeline by stage'} className="lg:col-span-2" action={<Link to="/deals" className="text-[12px] text-neutral-500 hover:text-ink inline-flex items-center gap-1">Open board <ArrowRight size={12} /></Link>}>
          <div className="h-[260px]">
            <ResponsiveContainer>
              <BarChart data={data.pipeline} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
                <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={(v) => inr(v, { compact: true })} width={56} />
                <Tooltip content={<ChartTip />} cursor={{ fill: '#fafafa' }} />
                <Bar dataKey="value" name="Pipeline value" radius={[4, 4, 0, 0]}>
                  {data.pipeline.map((p) => <Cell key={p.stage} fill={p.color || stageColor(p.stage, data.pipeline.map((x) => ({ key: x.stage })))} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid gap-2 mt-2" style={{ gridTemplateColumns: `repeat(${data.pipeline.length || 1}, minmax(0, 1fr))` }}>
            {data.pipeline.map((p) => (
              <div key={p.stage} className="text-center">
                <div className="text-[12px] text-neutral-500">{p.count} deals</div>
                <div className="text-[12px] font-medium">MRR {inr(p.mrr, { compact: true })}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="My follow-ups due" action={<Link to="/activities" className="text-[12px] text-neutral-500 hover:text-ink">All tasks</Link>} bodyClass="px-2 pb-3 pt-2">
          {data.myTasks.length ? data.myTasks.map((t) => {
            const Icon = ACTIVITY_ICON[t.type] || Clock;
            const late = new Date(t.dueAt) < new Date();
            const link = t.deal ? `/deals/${t.deal._id}` : t.lead ? `/leads/${t.lead._id}` : t.account ? `/accounts/${t.account._id}` : '/activities';
            return (
              <Link to={link} key={t._id} className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-neutral-50">
                <Icon size={15} className="mt-0.5 text-neutral-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium truncate">{t.subject}</div>
                  <div className="text-[12px] text-neutral-500 truncate">{t.deal?.name || personName(t.lead) || t.account?.name}</div>
                </div>
                <span className={`text-[11.5px] whitespace-nowrap ${late ? 'text-brand-600 font-medium' : 'text-neutral-400'}`}>{relative(t.dueAt)}</span>
              </Link>
            );
          }) : <Empty title="Nothing due" hint="No open tasks for today." />}
        </Section>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-4">
        <Section title="Hardware & services won, last 6 months" className="lg:col-span-2">
          <div className="h-[220px]">
            <ResponsiveContainer>
              <BarChart data={data.trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="35%">
                <CartesianGrid vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} />
                <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={(v) => inr(v, { compact: true })} width={56} />
                <Tooltip content={<ChartTip />} cursor={{ fill: '#fafafa' }} />
                <Bar dataKey="hardware" name="One-time value" fill="#111111" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-2 mt-3 overflow-x-auto">
            {data.trend.map((t) => (
              <div key={t.month} className="flex-1 min-w-[70px] rounded-lg bg-neutral-50 px-2.5 py-2 text-center">
                <div className="text-[11px] text-neutral-500">{t.month} new MRR</div>
                <div className="text-[13px] font-semibold text-brand-700">{t.newMrr ? `+${inr(t.newMrr, { compact: true })}` : '—'}</div>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Leads by source">
          <BarList rows={data.leadsBySource.slice(0, 8)} labelKey="source" valueKey="count" color="#CC0000" />
        </Section>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-4">
        <Section title="Pipeline by industry">
          {data.industryMix.length ? <BarList rows={data.industryMix.slice(0, 7)} labelKey="industry" valueKey="value" format={(v) => inr(v, { compact: true })} /> : <Empty title="No deals yet" />}
        </Section>
        <Section title="Upcoming renewals" action={can('subscriptions', 'read') && <Link to="/subscriptions" className="text-[12px] text-neutral-500 hover:text-ink">All subscriptions</Link>} bodyClass="px-2 pb-3 pt-2">
          {data.renewals.length ? data.renewals.map((r) => (
            <Link to={`/accounts/${r.account?._id}`} key={r._id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-neutral-50">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium truncate">{r.account?.name}</div>
                <div className="text-[12px] text-neutral-500 truncate">{r.planName} · {r.devices} devices</div>
              </div>
              <div className="text-right">
                <div className="text-[12px] font-medium">{date(r.renewalDate, { day: 'numeric', month: 'short' })}</div>
                <Badge className={SUB_STATUS_STYLE[r.status]}>{titleCase(r.status)}</Badge>
              </div>
            </Link>
          )) : <Empty title="No renewals due" />}
        </Section>
        <Section title="Leaderboard · won, last 3 months" bodyClass="px-2 pb-3 pt-2">
          {data.leaderboard.length ? data.leaderboard.map((l, i) => (
            <div key={l._id} className="flex items-center gap-3 px-3 py-2">
              <span className={`w-5 text-center text-[12px] font-semibold ${i === 0 ? 'text-brand-600' : 'text-neutral-400'}`}>{i + 1}</span>
              <Avatar user={l.user} size={28} />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium truncate">{l.user?.name || 'Unassigned'}</div>
                <div className="text-[12px] text-neutral-500">{l.count} deals</div>
              </div>
              <div className="text-[13px] font-semibold tabular-nums">{inr(l.value, { compact: true })}</div>
            </div>
          )) : <Empty title="No wins yet" hint="Close a deal to get on the board." />}
        </Section>
      </div>

      {can('campaigns', 'read') && data.campaigns.length > 0 && (
        <Section title="Campaign performance" className="mt-4" action={<Link to="/campaigns" className="text-[12px] text-neutral-500 hover:text-ink">All campaigns</Link>} bodyClass="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr><th className="th">Campaign</th><th className="th">Channel</th><th className="th text-right">Reach</th><th className="th text-right">Opened</th><th className="th text-right">Clicked</th><th className="th text-right">Leads</th><th className="th text-right">Cost / lead</th></tr></thead>
            <tbody>
              {data.campaigns.map((c) => (
                <tr key={c._id}>
                  <td className="td font-medium"><span className="inline-flex items-center gap-2"><Megaphone size={14} className="text-brand-600" />{c.name}</span></td>
                  <td className="td">{titleCase(c.channel)}</td>
                  <td className="td text-right tabular-nums">{num(c.metrics.sent)}</td>
                  <td className="td text-right tabular-nums">{num(c.metrics.opened)}</td>
                  <td className="td text-right tabular-nums">{num(c.metrics.clicked)}</td>
                  <td className="td text-right tabular-nums font-semibold">{num(c.metrics.leads)}</td>
                  <td className="td text-right tabular-nums">{c.metrics.leads ? inr((c.spend || 0) / c.metrics.leads) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
    </div>
  );
}

/** The radar's most urgent counts, with a link to the full list. */
function RadarStrip({ radar }) {
  if (!radar) return null;
  const pick = ['returning', 'unassigned', 'untouched', 'no_followup', 'overdue_deals', 'renewals', 'quiet_customers'];
  const items = radar.sections.filter((s) => pick.includes(s.key) && s.count);
  if (!items.length) return null;
  const returning = radar.sections.find((s) => s.key === 'returning')?.count || 0;
  return (
    <Link to="/radar" className="card mb-4 px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 hover:border-neutral-300">
      <span className="font-semibold text-[14px] flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-brand-600" />Follow-up radar</span>
      {returning > 0 && <span className="text-[13px] font-semibold text-brand-700">{returning} returning customer{returning > 1 ? 's' : ''} waiting</span>}
      {items.filter((s) => s.key !== 'returning').map((s) => (
        <span key={s.key} className="text-[13px] text-neutral-600"><b className="tabular-nums text-neutral-900">{s.count}</b> {s.title.toLowerCase()}</span>
      ))}
      <span className="ml-auto text-[13px] font-medium text-brand-700">Open radar →</span>
    </Link>
  );
}
