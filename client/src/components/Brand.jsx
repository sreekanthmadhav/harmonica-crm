export function Logo({ light = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="7" fill={light ? '#fff' : '#111'} />
        <path d="M4 16c3-7 5-7 8 0s5 7 8 0 5-7 8 0" fill="none" stroke="#CC0000" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="leading-none">
        <div className={`font-bold tracking-tight text-[16px] ${light ? 'text-white' : 'text-ink'}`}>Kabani</div>
        <div className={`text-[10px] tracking-[.18em] uppercase mt-0.5 ${light ? 'text-neutral-400' : 'text-neutral-500'}`}>Group CRM</div>
      </div>
    </div>
  );
}

export function PhaseWaves({ className = '' }) {
  return <div className={`waves-bg ${className}`} />;
}
