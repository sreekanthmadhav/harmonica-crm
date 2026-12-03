/** Indian-style money: ₹4,50,000 or compact ₹4.5L / ₹1.2Cr. */
export function inr(n, { compact = false } = {}) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  const v = Number(n);
  if (compact) {
    const a = Math.abs(v);
    if (a >= 1e7) return `₹${(v / 1e7).toFixed(a >= 1e8 ? 1 : 2).replace(/\.0+$/, '')}Cr`;
    if (a >= 1e5) return `₹${(v / 1e5).toFixed(a >= 1e6 ? 1 : 2).replace(/\.0+$/, '')}L`;
    if (a >= 1e3) return `₹${(v / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `₹${Math.round(v).toLocaleString('en-IN')}`;
}

export function num(n) {
  return n == null ? '—' : Number(n).toLocaleString('en-IN');
}

export function date(d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', opts);
}

export function dateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function relative(d) {
  if (!d) return '';
  const diff = new Date(d).getTime() - Date.now();
  const abs = Math.abs(diff);
  const units = [
    ['year', 31536e6], ['month', 2592e6], ['week', 6048e5], ['day', 864e5], ['hour', 36e5], ['minute', 6e4],
  ];
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [u, ms] of units) if (abs >= ms) return rtf.format(Math.round(diff / ms), u);
  return 'just now';
}

export const titleCase = (s = '') => String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const personName = (p) => (p ? p.name || [p.firstName, p.lastName].filter(Boolean).join(' ') : '');

export function pctChange(now, before) {
  if (!before) return now ? 100 : 0;
  return Math.round(((now - before) / before) * 100);
}
