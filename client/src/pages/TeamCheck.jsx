import { AlertTriangle, Forward } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { Avatar, Badge, PageHeader, PageLoader, Empty } from '../components/ui.jsx';
import { ROLE_STYLE } from '../lib/constants.js';
import { relative, dateTime } from '../lib/format.js';

/** Team check for managers: who has calls waiting, what is late, who was handed calls, and when each person last used the CRM. */
export default function TeamCheck() {
  const { data, loading } = useFetch('/team');
  if (loading && !data) return <PageLoader />;
  const rows = data?.data || [];
  const days = data?.rules?.inactiveDays || 3;
  const n = (v, bad) => <span className={`tabular-nums ${v && bad ? 'text-brand-700 font-semibold' : v ? '' : 'text-neutral-400'}`}>{v || '0'}</span>;
  return (
    <div>
      <PageHeader kicker="Sell" title="Team check" subtitle="Everyone below you in the reporting line: calls waiting, calls late, calls handed to them, and when they last used the CRM." />
      <div className="card overflow-x-auto">
        {rows.length ? (
          <table className="w-full text-sm">
            <thead><tr>
              <th className="th">Person</th><th className="th">Reports to</th><th className="th">Last used the CRM</th>
              <th className="th text-right">Calls waiting</th><th className="th text-right">Late</th><th className="th text-right">Handed to them</th><th className="th text-right">Asked of others</th><th className="th text-right">Calls, last 7 days</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className={r.inactive ? 'bg-red-50/60' : ''}>
                  <td className="td">
                    <div className="flex items-center gap-2.5">
                      <Avatar user={r} size={28} />
                      <div className="min-w-0">
                        <div className="font-medium truncate">{r.name}</div>
                        <div className="text-[12px] text-neutral-500 truncate flex items-center gap-1.5">{r.title && r.title !== r.roleLabel && <span className="truncate">{r.title}</span>}<Badge className={ROLE_STYLE[r.role]}>{r.roleLabel}</Badge></div>
                      </div>
                    </div>
                  </td>
                  <td className="td text-neutral-600">{r.manager?.name || '—'}</td>
                  <td className="td" title={r.lastSeenAt ? dateTime(r.lastSeenAt) : ''}>
                    {r.lastSeenAt ? relative(r.lastSeenAt) : <span className="text-neutral-400">never</span>}
                    {r.inactive && <div className="text-[11.5px] text-brand-700 flex items-center gap-1 mt-0.5"><AlertTriangle size={12} /> Not in for {days}+ days with calls waiting</div>}
                  </td>
                  <td className="td text-right">{n(r.open)}</td>
                  <td className="td text-right">{n(r.overdue, true)}</td>
                  <td className="td text-right whitespace-nowrap">{r.handedToThem ? <span className="inline-flex items-center gap-1 tabular-nums"><Forward size={12} className="text-indigo-600" />{r.handedToThem}{r.handedLate ? <span className="text-brand-700 font-semibold"> ({r.handedLate} late)</span> : null}</span> : n(0)}</td>
                  <td className="td text-right">{n(r.askedOfOthers)}</td>
                  <td className="td text-right">{n(r.calls7d)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty title="No one to show" />}
      </div>
      <p className="text-[12.5px] text-neutral-500 mt-3">A handed-over call that is not made alerts the caller and the person who asked after 2 hours, and their managers after a day. The hours are set in server/src/config/handoffs.js.</p>
    </div>
  );
}
