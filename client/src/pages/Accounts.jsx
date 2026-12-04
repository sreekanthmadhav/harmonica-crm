import { useAuth } from '../context/AuthContext.jsx';
import ListPage from '../components/ListPage.jsx';
import { accountFields } from '../lib/schemas.js';
import { OwnerCell, StatusBadge, Badge } from '../components/ui.jsx';
import { ACCOUNT_TYPE_STYLE } from '../lib/constants.js';
import { inr, num } from '../lib/format.js';
import { TierBadge, TIER_STYLE } from '../components/Care.jsx';

const HEALTH = { good: 'bg-emerald-50 text-emerald-700 border-emerald-200', watch: 'bg-amber-50 text-amber-700 border-amber-200', at_risk: 'bg-red-50 text-red-700 border-red-200' };

export default function Accounts() {
  const { meta } = useAuth();
  return (
    <ListPage
      title="Accounts"
      kicker="Sell"
      subtitle="Customer companies shared by every company in the group, with their sites"
      endpoint="/accounts"
      companyColumn={false}
      resource="accounts"
      createLabel="New account"
      fields={accountFields}
      defaults={{ type: 'prospect', health: 'good', address: { country: 'India' } }}
      linkTo={(r) => `/accounts/${r._id}`}
      filters={[
        { key: 'type', label: 'Type', options: ['prospect', 'customer', 'partner', 'channel', 'churned'] },
        { key: 'industry', label: 'Industry', options: meta?.industries || [] },
        { key: 'health', label: 'Health', options: ['good', 'watch', 'at_risk'] },
        { key: 'relationship.tier', label: 'Tier', options: Object.entries(TIER_STYLE).map(([value, t]) => ({ value, label: t.label })) },
        { key: 'relationship.dormant', label: 'Dormant', options: [{ value: 'true', label: 'Dormant only' }] },
      ]}
      columns={[
        { key: 'name', label: 'Account', render: (r) => <div><div className="font-medium">{r.name}</div><div className="text-[12px] text-neutral-500">{r.address?.city}</div></div>, csv: (r) => r.name },
        { key: 'type', label: 'Type', render: (r) => <StatusBadge value={r.type} styles={ACCOUNT_TYPE_STYLE} />, csv: (r) => r.type },
        { key: 'tier', label: 'Tier', render: (r) => <TierBadge relationship={r.relationship} showProspect />, csv: (r) => r.relationship?.tier },
        { key: 'ltv', label: 'Lifetime value', className: 'text-right', render: (r) => (r.relationship?.lifetimeValue ? inr(r.relationship.lifetimeValue, { compact: true }) : '—'), csv: (r) => r.relationship?.lifetimeValue },
        { key: 'industry', label: 'Industry' },
        { key: 'sites', label: 'Sites', className: 'text-right', render: (r) => num(r.sites?.length || 0), csv: (r) => r.sites?.length },
        { key: 'load', label: 'Connected load', className: 'text-right', render: (r) => { const kw = (r.sites || []).reduce((a, s) => a + (s.connectedLoadKw || 0), 0); return kw ? `${num(kw)} kW` : '—'; }, csv: (r) => (r.sites || []).reduce((a, s) => a + (s.connectedLoadKw || 0), 0) },
        { key: 'annualEnergySpend', label: 'Energy spend / yr', className: 'text-right', render: (r) => inr(r.annualEnergySpend, { compact: true }), csv: (r) => r.annualEnergySpend },
        { key: 'health', label: 'Health', render: (r) => <Badge className={HEALTH[r.health]}>{r.health?.replace('_', ' ')}</Badge>, csv: (r) => r.health },
        { key: 'owner', label: 'Owner', render: (r) => <OwnerCell user={r.owner} />, csv: (r) => r.owner?.name },
      ]}
    />
  );
}
