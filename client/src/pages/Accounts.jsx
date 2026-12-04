import { useAuth } from '../context/AuthContext.jsx';
import ListPage from '../components/ListPage.jsx';
import { accountFields } from '../lib/schemas.js';
import { OwnerCell, StatusBadge, Badge, TierBadge } from '../components/ui.jsx';
import { ACCOUNT_TYPE_STYLE, TIER_LABEL } from '../lib/constants.js';
import { useCompany } from '../context/CompanyContext.jsx';
import { CompanyTag } from '../components/CompanySwitcher.jsx';
import { inr } from '../lib/format.js';

const HEALTH = { good: 'bg-emerald-50 text-emerald-700 border-emerald-200', watch: 'bg-amber-50 text-amber-700 border-amber-200', at_risk: 'bg-red-50 text-red-700 border-red-200' };

export default function Accounts() {
  const { meta } = useAuth();
  const { byId } = useCompany();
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
        { key: 'tier', label: 'Tier', options: Object.entries(TIER_LABEL).map(([value, label]) => ({ value, label })) },
        { key: 'type', label: 'Type', options: ['prospect', 'customer', 'partner', 'channel', 'churned'] },
        { key: 'industry', label: 'Industry', options: meta?.industries || [] },
        { key: 'health', label: 'Health', options: ['good', 'watch', 'at_risk'] },
      ]}
      columns={[
        { key: 'name', label: 'Account', render: (r) => <div><div className="font-medium">{r.name}</div><div className="text-[12px] text-neutral-500">{r.address?.city}</div></div>, csv: (r) => r.name },
        { key: 'tier', label: 'Tier', render: (r) => <TierBadge tier={r.tier} />, csv: (r) => r.tier },
        { key: 'type', label: 'Type', render: (r) => <StatusBadge value={r.type} styles={ACCOUNT_TYPE_STYLE} />, csv: (r) => r.type },
        { key: 'industry', label: 'Industry' },
        { key: 'firmsBought', label: 'Bought from', render: (r) => (r.firmsBought?.length ? <div className="flex flex-col gap-0.5">{r.firmsBought.map((f) => <CompanyTag key={f} company={byId(f)} />)}</div> : <span className="text-neutral-300">—</span>), csv: (r) => (r.firmsBought || []).map((f) => byId(f)?.name).join('; ') },
        { key: 'lifetimeValue', label: 'Lifetime value', className: 'text-right', render: (r) => <span className="tabular-nums">{r.lifetimeValue ? inr(r.lifetimeValue, { compact: true }) : '—'}</span>, csv: (r) => r.lifetimeValue },
        { key: 'lastPurchaseAt', label: 'Last bought', className: 'hidden', render: () => null, csv: (r) => r.lastPurchaseAt },
        { key: 'annualEnergySpend', label: 'Energy spend / yr', className: 'hidden', render: () => null, csv: (r) => r.annualEnergySpend },
        { key: 'health', label: 'Health', render: (r) => <Badge className={HEALTH[r.health]}>{r.health?.replace('_', ' ')}</Badge>, csv: (r) => r.health },
        { key: 'owner', label: 'Owner', render: (r) => <OwnerCell user={r.owner} />, csv: (r) => r.owner?.name },
      ]}
    />
  );
}
