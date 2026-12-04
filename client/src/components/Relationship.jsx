import { Plus, Sparkles, Moon } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { Section, TierBadge, Badge } from './ui.jsx';
import { CompanyMark } from './CompanySwitcher.jsx';
import { inr, date } from '../lib/format.js';
import { TIER_HINT } from '../lib/constants.js';

const STATUS_STYLE = {
  'repeat customer': 'bg-sky-50 text-sky-700 border-sky-200',
  customer: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'in pipeline': 'bg-amber-50 text-amber-800 border-amber-200',
  'lost before': 'bg-neutral-50 text-neutral-500 border-neutral-200',
  'not yet': 'bg-white text-neutral-400 border-dashed border-neutral-300',
};

/** What this customer has bought from each company in the group, and where to cross-sell next. */
export default function Relationship({ accountId, onCrossSell, canCreateDeal }) {
  const { data } = useFetch(`/accounts/${accountId}/relationship`);
  if (!data) return null;
  const { account: a, rows, crossSell } = data;
  return (
    <Section title="Relationship with the group" action={<span className="flex items-center gap-1.5">{a.dormant && <Badge className="bg-amber-50 text-amber-800 border-amber-200" title="No recorded contact for 90 days"><Moon size={11} />Dormant</Badge>}<TierBadge tier={a.tier} /></span>} bodyClass="p-0">
      <div className="grid grid-cols-3 divide-x divide-neutral-100 border-b border-neutral-100">
        {[['Lifetime value', inr(a.lifetimeValue || 0, { compact: true })], ['Deals won', a.wonDeals || 0], ['Customer since', a.firstPurchaseAt ? date(a.firstPurchaseAt) : '—']].map(([l, v]) => (
          <div key={l} className="px-4 py-3"><div className="text-[11.5px] text-neutral-500">{l}</div><div className="font-semibold tabular-nums">{v}</div></div>
        ))}
      </div>
      <div className="px-4 py-1.5 text-[12px] text-neutral-500 border-b border-neutral-100">{TIER_HINT[a.tier || 'prospect']}</div>
      <div>
        {rows.map((r) => (
          <div key={r.company._id} className="flex items-center gap-3 px-4 py-2.5 border-b border-neutral-100 last:border-0">
            <CompanyMark company={r.company} size={26} />
            <div className="flex-1 min-w-0">
              <div className="text-[13.5px] font-medium">{r.company.name}</div>
              <div className="text-[12px] text-neutral-500">
                {r.wonDeals ? `${inr(r.wonValue, { compact: true })} won · last ${date(r.lastWonAt)}` : r.openDeals ? `${r.openDeals} open · ${inr(r.openValue, { compact: true })}` : 'No deals yet'}
                {r.nextRenewal && ` · renews ${date(r.nextRenewal)}`}
              </div>
            </div>
            <Badge className={STATUS_STYLE[r.status]}>{r.status}</Badge>
            {r.status === 'not yet' && canCreateDeal && (
              <button className="btn-ghost btn-sm" title={`Open a ${r.company.name} deal`} onClick={() => onCrossSell(r.company)}><Plus size={14} /></button>
            )}
          </div>
        ))}
      </div>
      {crossSell.length > 0 && (
        <div className="px-4 py-3 bg-neutral-50 border-t border-neutral-100 text-[12.5px] text-neutral-700 flex items-start gap-2 rounded-b-xl">
          <Sparkles size={14} className="text-brand-600 mt-0.5 shrink-0" />
          <span>Already a customer of the group. Introduce {crossSell.map((c) => c.name).join(' and ')} through the same owner, who knows them.</span>
        </div>
      )}
    </Section>
  );
}
