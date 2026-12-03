import { TrendingUp, TrendingDown } from 'lucide-react';

export function Kpi({ label, value, sub, delta, icon: Icon, accent = false }) {
  const up = delta > 0;
  return (
    <div className={`card p-4 ${accent ? '!bg-ink !border-ink text-white' : ''}`}>
      <div className="flex items-center justify-between">
        <div className={`text-[12px] font-medium ${accent ? 'text-neutral-400' : 'text-neutral-500'}`}>{label}</div>
        {Icon && <Icon size={16} className={accent ? 'text-brand-500' : 'text-neutral-400'} />}
      </div>
      <div className="text-[26px] font-semibold tracking-tight mt-1.5 leading-none">{value}</div>
      <div className="flex items-center gap-2 mt-2 text-[12px] min-h-[16px]">
        {delta != null && delta !== 0 && (
          <span className={`inline-flex items-center gap-0.5 font-medium ${up ? 'text-emerald-600' : 'text-brand-600'}`}>
            {up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{Math.abs(delta)}%
          </span>
        )}
        {sub && <span className={accent ? 'text-neutral-400' : 'text-neutral-500'}>{sub}</span>}
      </div>
    </div>
  );
}
