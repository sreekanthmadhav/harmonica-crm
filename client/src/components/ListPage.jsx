import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Download } from 'lucide-react';
import { useFetch, useDebounced } from '../api/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { CompanyTag } from './CompanySwitcher.jsx';
import { RecordDrawer } from './RecordForm.jsx';
import { Empty, PageHeader, Pager, Spinner } from './ui.jsx';

function toCsv(rows, columns) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = columns.map((c) => esc(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => esc(c.csv ? c.csv(r) : c.render ? '' : r[c.key])).join(',')).join('\n');
  return `${head}\n${body}`;
}

/**
 * Generic searchable, filterable, paged table with a create/edit drawer.
 * columns: [{ key, label, render(row), className, csv(row) }]
 */
export default function ListPage({
  title, subtitle, kicker, endpoint, resource, columns, fields, linkTo, filters, defaultParams = {},
  createLabel = 'New', defaults, transform, headerExtra, extraActions, emptyHint, rowClass, companyColumn = true,
}) {
  const { can } = useAuth();
  const { isAll, company } = useCompany();
  if (isAll && companyColumn) columns = [{ key: 'firm', label: 'Company', render: (r) => <CompanyTag company={r.firm} />, csv: (r) => r.firm?.name }, ...columns];
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [filterValues, setFilterValues] = useState({});
  const [editing, setEditing] = useState(null);
  const dq = useDebounced(q);
  const params = { ...defaultParams, ...filterValues, q: dq, page, limit: 25 };
  const { data, loading, reload } = useFetch(endpoint, params);
  const rows = data?.data || [];

  const exportCsv = async () => {
    const all = await (await import('../api/client.js')).api.get(endpoint, { ...params, page: 1, limit: 500 });
    const blob = new Blob([toCsv(all.data, columns)], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${resource}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={company ? <>{company.name} · {subtitle}</> : subtitle}
        kicker={kicker}
        actions={
          <>
            {extraActions?.(reload)}
            {can(resource, 'export') && <button className="btn-outline" onClick={exportCsv}><Download size={15} /> Export</button>}
            {fields && can(resource, 'create') && <button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> {createLabel}</button>}
          </>
        }
      />
      {headerExtra}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-neutral-200">
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input className="input pl-9" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          {filters?.map((f) => (
            <select key={f.key} className="input !w-auto min-w-[140px]" value={filterValues[f.key] || ''} onChange={(e) => { setFilterValues((s) => ({ ...s, [f.key]: e.target.value })); setPage(1); }}>
              <option value="">{f.label}: all</option>
              {f.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
            </select>
          ))}
          {loading && <Spinner />}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>{columns.map((c) => <th key={c.key || c.label} className={`th ${c.className || ''}`}>{c.label}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className={`hover:bg-neutral-50 cursor-pointer ${rowClass?.(r) || ''}`} onClick={() => (linkTo ? nav(linkTo(r)) : can(resource, 'update') && fields && setEditing(r))}>
                  {columns.map((c) => <td key={c.key || c.label} className={`td ${c.className || ''}`}>{c.render ? c.render(r) : r[c.key] ?? <span className="text-neutral-300">—</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && !rows.length && <Empty title={`No ${title.toLowerCase()} found`} hint={emptyHint} />}
        <Pager page={data?.page || 1} pages={data?.pages || 1} total={data?.total} onPage={setPage} />
      </div>
      {fields && (
        <RecordDrawer
          open={Boolean(editing)}
          onClose={() => setEditing(null)}
          title={editing?._id ? `Edit ${createLabel.replace(/^New /, '').toLowerCase()}` : createLabel}
          endpoint={endpoint}
          fields={fields}
          record={editing?._id ? editing : null}
          defaults={defaults}
          transform={transform}
          onSaved={(saved) => (linkTo && !editing?._id ? nav(linkTo(saved)) : reload())}
        />
      )}
    </div>
  );
}
