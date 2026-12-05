import { InfoRow, Badge } from './ui.jsx';
import { date, inr, num } from '../lib/format.js';

const MONEY = /₹/;

function show(def, v) {
  if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return null;
  if (def.type === 'checkbox') return v ? 'Yes' : 'No';
  if (def.type === 'date') return date(v);
  if (def.type === 'multi') return <span className="inline-flex flex-wrap gap-1 justify-end">{v.map((x) => <Badge key={x}>{x}</Badge>)}</span>;
  if (def.type === 'number') return MONEY.test(def.label) ? inr(v) : num(v);
  return String(v);
}

/** The company's own fields for a lead or deal (Company.fields.lead / .deal), as read-only rows. */
export default function CompanyDetails({ company, kind, details }) {
  const defs = company?.fields?.[kind] || [];
  if (!defs.length) return null;
  return defs.map((d) => <InfoRow key={d.key} label={d.label.replace(/ \(.*\)$/, '')}>{show(d, details?.[d.key])}</InfoRow>);
}
