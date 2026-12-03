import { useAuth } from '../context/AuthContext.jsx';
import ListPage from '../components/ListPage.jsx';
import { subscriptionFields } from '../lib/schemas.js';
import { StatusBadge, OwnerCell } from '../components/ui.jsx';
import { Kpi } from '../components/Kpi.jsx';
import { SUB_STATUS_STYLE } from '../lib/constants.js';
import { inr, date, num, relative } from '../lib/format.js';
import { useFetch } from '../api/hooks.js';
import { Repeat, Cpu, AlertTriangle, CalendarClock } from 'lucide-react';

function Summary() {
  const { data } = useFetch('/subscriptions', { limit: 500 });
  const rows = data?.data || [];
  const live = rows.filter((r) => ['active', 'trial'].includes(r.status));
  const mrr = live.reduce((a, r) => a + r.mrr, 0);
  const soon = rows.filter((r) => r.status !== 'cancelled' && new Date(r.renewalDate) < new Date(Date.now() + 60 * 864e5));
  const pastDue = rows.filter((r) => r.status === 'past_due');
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
      <Kpi accent label="MRR (active + trial)" value={inr(mrr, { compact: true })} sub={`ARR ${inr(mrr * 12, { compact: true })}`} icon={Repeat} />
      <Kpi label="Devices billed" value={num(live.reduce((a, r) => a + r.devices, 0))} sub={`${live.length} subscriptions`} icon={Cpu} />
      <Kpi label="Renewing in 60 days" value={num(soon.length)} sub={`${inr(soon.reduce((a, r) => a + r.mrr * 12, 0), { compact: true })} ARR`} icon={CalendarClock} />
      <Kpi label="Past due" value={num(pastDue.length)} sub={`${inr(pastDue.reduce((a, r) => a + r.mrr, 0), { compact: true })} MRR at risk`} icon={AlertTriangle} />
    </div>
  );
}

export default function Subscriptions() {
  useAuth();
  return (
    <ListPage
      title="Subscriptions"
      kicker="Grow"
      subtitle="Cloud plans and services billed per device or site. Renewal reminders go out 30 days ahead."
      endpoint="/subscriptions"
      resource="subscriptions"
      createLabel="New subscription"
      fields={subscriptionFields}
      defaults={{ status: 'active', billingCycle: 'yearly', autoRenew: true, devices: 1 }}
      headerExtra={<Summary />}
      filters={[{ key: 'status', label: 'Status', options: ['trial', 'active', 'past_due', 'cancelled'] }, { key: 'renewingWithin', label: 'Renewing', options: [{ value: 30, label: 'within 30 days' }, { value: 90, label: 'within 90 days' }] }]}
      rowClass={(r) => (r.status === 'past_due' ? 'bg-red-50/40' : '')}
      columns={[
        { key: 'account', label: 'Account', render: (r) => <span className="font-medium">{r.account?.name}</span>, csv: (r) => r.account?.name },
        { key: 'planName', label: 'Plan' },
        { key: 'devices', label: 'Devices', className: 'text-right' },
        { key: 'mrr', label: 'MRR', className: 'text-right font-medium', render: (r) => inr(r.mrr), csv: (r) => r.mrr },
        { key: 'arr', label: 'ARR', className: 'text-right', render: (r) => inr(r.mrr * 12, { compact: true }), csv: (r) => r.mrr * 12 },
        { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} styles={SUB_STATUS_STYLE} />, csv: (r) => r.status },
        { key: 'renewalDate', label: 'Renews', render: (r) => <div><div>{date(r.renewalDate)}</div><div className={`text-[12px] ${new Date(r.renewalDate) < new Date(Date.now() + 30 * 864e5) ? 'text-brand-600' : 'text-neutral-400'}`}>{relative(r.renewalDate)}</div></div>, csv: (r) => r.renewalDate },
        { key: 'owner', label: 'Owner', render: (r) => <OwnerCell user={r.owner} />, csv: (r) => r.owner?.name },
      ]}
    />
  );
}
