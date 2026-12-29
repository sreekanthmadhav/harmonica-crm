import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Loader2, Inbox, ChevronLeft, ChevronRight } from 'lucide-react';
import { titleCase } from '../lib/format.js';
import { TIER_STYLE, TIER_LABEL, TIER_HINT } from '../lib/constants.js';

export function Badge({ children, className = '', style, title }) {
  return <span title={title} style={style} className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11.5px] font-medium leading-4 whitespace-nowrap ${className || 'bg-neutral-100 text-neutral-700 border-neutral-200'}`}>{children}</span>;
}

export function StatusBadge({ value, styles, labels }) {
  if (!value) return null;
  return <Badge className={styles?.[value]}>{labels?.[value] || titleCase(value)}</Badge>;
}

export function Avatar({ user, size = 28 }) {
  if (!user) return <span className="inline-block rounded-full bg-neutral-200" style={{ width: size, height: size }} />;
  const initials = (user.name || '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span title={user.name} className="inline-flex items-center justify-center rounded-full text-white font-semibold shrink-0 ring-2 ring-white" style={{ width: size, height: size, fontSize: size * 0.38, background: user.avatarColor || '#111' }}>
      {initials}
    </span>
  );
}

export function OwnerCell({ user }) {
  if (!user) return <span className="text-neutral-400">Unassigned</span>;
  return <span className="inline-flex items-center gap-2"><Avatar user={user} size={22} /><span className="truncate">{user.name}</span></span>;
}

export function Spinner({ className = '' }) {
  return <Loader2 className={`animate-spin text-neutral-400 ${className}`} size={18} />;
}

export function PageLoader() {
  return <div className="flex items-center justify-center py-24"><Spinner className="!text-brand-600" /></div>;
}

export function Empty({ title = 'Nothing here yet', hint, action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="h-11 w-11 rounded-full bg-neutral-100 flex items-center justify-center mb-3"><Icon size={20} className="text-neutral-400" /></div>
      <div className="font-medium text-neutral-800">{title}</div>
      {hint && <div className="text-sm text-neutral-500 mt-1 max-w-sm">{hint}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, kicker, actions, back }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div className="min-w-0">
        {back && <Link to={back.to} className="inline-flex items-center gap-1 text-[13px] text-neutral-500 hover:text-ink mb-1.5"><ChevronLeft size={14} />{back.label}</Link>}
        {kicker && <div className="kicker mb-1">{kicker}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-ink truncate">{title}</h1>
        {subtitle && <div className="text-sm text-neutral-500 mt-0.5">{subtitle}</div>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width = 'max-w-xl' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <div className={`relative h-full w-full ${width} bg-white shadow-pop flex flex-col animate-slide-in`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-neutral-200">
          <div>
            <div className="text-[17px] font-semibold">{title}</div>
            {subtitle && <div className="text-sm text-neutral-500">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="p-1.5 -mr-1.5 rounded-md hover:bg-neutral-100"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">{children}</div>
        {footer && <div className="px-6 py-3.5 border-t border-neutral-200 bg-neutral-50 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, width = 'max-w-md' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div className={`relative w-full ${width} bg-white rounded-xl shadow-pop animate-fade-in`}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200">
          <div className="font-semibold">{title}</div>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-neutral-100"><X size={16} /></button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-neutral-200 bg-neutral-50 rounded-b-xl flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Pager({ page, pages, total, onPage }) {
  if (!total) return null;
  return (
    <div className="flex items-center justify-between px-4 py-2.5 text-[13px] text-neutral-500">
      <span>{total.toLocaleString('en-IN')} records</span>
      <div className="flex items-center gap-1">
        <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={15} /></button>
        <span>Page {page} of {pages}</span>
        <button className="btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={15} /></button>
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1 border-b border-neutral-200 mb-4 overflow-x-auto">
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)} className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition ${value === t.value ? 'border-brand-600 text-ink' : 'border-transparent text-neutral-500 hover:text-ink'}`}>
          {t.label}{t.count != null && <span className="ml-1.5 text-[11px] text-neutral-400">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function FilterChips({ options, value, onChange, allLabel = 'All' }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {[{ value: '', label: allLabel }, ...options].map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={`chip ${value === o.value ? 'bg-ink text-white border-ink' : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400'}`}>
          {o.label}{o.count != null && <span className={value === o.value ? 'text-neutral-300' : 'text-neutral-400'}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint, error, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      {children}
      {error ? <span className="block text-[12px] text-brand-600 mt-1">{error}</span> : hint ? <span className="block text-[12px] text-neutral-400 mt-1">{hint}</span> : null}
    </label>
  );
}

export function InfoRow({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b border-neutral-100 last:border-0 text-sm">
      <span className="text-neutral-500 shrink-0">{label}</span>
      <span className="text-right text-ink min-w-0 break-words">{children || <span className="text-neutral-300">—</span>}</span>
    </div>
  );
}

export function Section({ title, action, children, className = '', bodyClass = 'p-5' }) {
  return (
    <div className={`card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between px-5 pt-4">
          <div className="text-[13px] font-semibold text-ink">{title}</div>
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </div>
  );
}

export function TierBadge({ tier = 'prospect' }) {
  return <Badge className={TIER_STYLE[tier]} title={TIER_HINT[tier]}>{TIER_LABEL[tier]}</Badge>;
}
