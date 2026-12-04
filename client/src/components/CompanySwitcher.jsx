import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, Layers, Globe, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompany } from '../context/CompanyContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function CompanyMark({ company, size = 28 }) {
  if (!company) {
    return <span className="inline-flex items-center justify-center rounded-lg bg-neutral-900 text-white shrink-0" style={{ width: size, height: size }}><Layers size={size * 0.5} /></span>;
  }
  if (company.logoUrl) return <img src={company.logoUrl} alt="" className="rounded-lg object-contain bg-white border border-neutral-200 shrink-0" style={{ width: size, height: size }} />;
  const initials = (company.shortName || company.name).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <span className="inline-flex items-center justify-center rounded-lg text-white font-bold shrink-0" style={{ width: size, height: size, background: company.brandColor || '#111', fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}

export function CompanyTag({ company }) {
  if (!company) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-neutral-600 whitespace-nowrap">
      <span className="h-2 w-2 rounded-full" style={{ background: company.brandColor }} />
      {company.shortName || company.name}
    </span>
  );
}

export default function CompanySwitcher() {
  const { companies, company, current, setCurrent, canSeeAll } = useCompany();
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  if (!companies.length) return null;

  const pick = (id) => {
    setCurrent(id);
    setOpen(false);
  };

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        onClick={() => companies.length > 1 && setOpen((o) => !o)}
        className="flex items-center gap-2.5 h-10 pl-1.5 pr-2.5 rounded-xl border border-neutral-200 bg-white hover:border-neutral-400 transition"
        style={company ? { boxShadow: `inset 3px 0 0 ${company.brandColor}` } : undefined}
      >
        <CompanyMark company={company} size={28} />
        <span className="text-left leading-tight hidden sm:block">
          <span className="block text-[13px] font-semibold max-w-[160px] truncate">{company ? company.name : 'All companies'}</span>
          <span className="block text-[11px] text-neutral-500 max-w-[160px] truncate">{company ? company.domain || company.tagline : `${companies.length} companies`}</span>
        </span>
        {companies.length > 1 && <ChevronDown size={15} className={`text-neutral-400 transition ${open ? 'rotate-180' : ''}`} />}
      </button>
      {open && (
        <div className="absolute left-0 mt-2 w-[420px] max-w-[92vw] card shadow-pop p-2 z-50 animate-fade-in">
          <div className="px-2 pt-1 pb-2 text-[11px] font-semibold tracking-[.14em] uppercase text-neutral-400">Switch company</div>
          <div className="grid grid-cols-2 gap-2">
            {companies.map((c) => (
              <button key={c._id} onClick={() => pick(c._id)}
                className={`relative text-left rounded-xl border p-3 transition hover:shadow-card ${current === c._id ? 'border-transparent ring-2' : 'border-neutral-200 hover:border-neutral-400'}`}
                style={current === c._id ? { '--tw-ring-color': c.brandColor } : undefined}>
                <div className="flex items-center gap-2.5">
                  <CompanyMark company={c} size={34} />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold truncate">{c.name}</div>
                    {c.domain && <div className="text-[11.5px] text-neutral-500 truncate flex items-center gap-1"><Globe size={10} />{c.domain}</div>}
                  </div>
                </div>
                {c.tagline && <div className="text-[11.5px] text-neutral-500 mt-2 line-clamp-2">{c.tagline}</div>}
                {current === c._id && <Check size={15} className="absolute top-2.5 right-2.5" style={{ color: c.brandColor }} />}
              </button>
            ))}
          </div>
          {canSeeAll && (
            <button onClick={() => pick('all')} className={`mt-2 w-full flex items-center gap-3 rounded-xl border p-3 text-left transition ${current === 'all' ? 'border-ink ring-1 ring-ink' : 'border-neutral-200 hover:border-neutral-400'}`}>
              <CompanyMark company={null} size={30} />
              <div className="flex-1"><div className="text-[13.5px] font-semibold">All companies</div><div className="text-[11.5px] text-neutral-500">Group view: combined pipeline, leads and revenue</div></div>
              {current === 'all' && <Check size={15} />}
            </button>
          )}
          {can('companies', 'update') && (
            <Link to="/companies" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2 px-3 py-2 text-[12.5px] text-neutral-500 hover:text-ink"><Settings2 size={13} /> Manage companies, products & pipelines</Link>
          )}
        </div>
      )}
    </div>
  );
}
