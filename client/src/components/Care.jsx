import { Crown, Repeat2, Sparkles, Network, Moon, UserRound } from 'lucide-react';
import { Badge } from './ui.jsx';

/** Customer tiers worked out on the server (services/care.js). */
export const TIER_STYLE = {
  prospect: { label: 'Prospect', icon: UserRound, className: 'bg-neutral-100 text-neutral-600 border-neutral-200' },
  new_customer: { label: 'New customer', icon: Sparkles, className: 'bg-sky-50 text-sky-700 border-sky-200' },
  repeat: { label: 'Repeat customer', icon: Repeat2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  group: { label: 'Group customer', icon: Network, className: 'bg-violet-50 text-violet-700 border-violet-200' },
  key_account: { label: 'Key account', icon: Crown, className: 'bg-amber-50 text-amber-800 border-amber-300' },
};

export function TierBadge({ relationship, showProspect = false }) {
  const tier = relationship?.tier || 'prospect';
  if (tier === 'prospect' && !showProspect) return null;
  const t = TIER_STYLE[tier];
  const Icon = t.icon;
  return (
    <span className="inline-flex items-center gap-1">
      <Badge className={t.className}><Icon size={11} />{t.label}</Badge>
      {relationship?.dormant && <Badge className="bg-neutral-800 text-white border-neutral-800"><Moon size={11} />Dormant</Badge>}
    </span>
  );
}

export function ReturningBadge() {
  return <Badge className="bg-amber-50 text-amber-800 border-amber-300"><Repeat2 size={11} />Returning customer</Badge>;
}
