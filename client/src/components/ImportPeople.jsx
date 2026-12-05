import { useMemo, useRef, useState } from 'react';
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { api } from '../api/client.js';
import { useCompany } from '../context/CompanyContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from './Toast.jsx';
import { Drawer, Field, Badge } from './ui.jsx';

export const TEMPLATE_URL = '/templates/contacts-import-template.csv';

/** Template columns: field key, header in the template, other headers we also recognise. */
export const IMPORT_FIELDS = [
  ['firstName', 'First name', ['first', 'firstname', 'given name']],
  ['lastName', 'Last name', ['last', 'lastname', 'surname', 'family name']],
  ['fullName', 'Name', ['full name', 'contact name', 'contact']],
  ['email', 'Email', ['e-mail', 'email address', 'mail']],
  ['phone', 'Phone', ['mobile', 'phone number', 'mobile number', 'contact number', 'tel']],
  ['whatsapp', 'WhatsApp', ['whatsapp number']],
  ['title', 'Job title', ['title', 'designation', 'position', 'role']],
  ['department', 'Department', []],
  ['company', 'Company', ['organisation', 'organization', 'company name', 'account', 'firm', 'business']],
  ['industry', 'Industry', ['sector']],
  ['city', 'City', ['town', 'location']],
  ['state', 'State', []],
  ['decisionRole', 'Buying role', ['decision role', 'buyer role']],
  ['persona', 'Persona', ['customer type', 'segment']],
  ['source', 'Source', ['lead source', 'channel']],
  ['interestedIn', 'Interested in', ['interest', 'interests', 'product', 'products', 'use case', 'use cases']],
  ['consentEmail', 'Email consent', ['email opt-in', 'email consent (yes/no)']],
  ['consentWhatsapp', 'WhatsApp consent', ['whatsapp opt-in', 'whatsapp consent (yes/no)']],
  ['tags', 'Tags', ['tag', 'labels']],
  ['ownerEmail', 'Owner email', ['owner', 'assigned to']],
  ['linkedin', 'LinkedIn', ['linkedin url']],
  ['notes', 'Notes', ['note', 'comments', 'remarks']],
];
const key = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const HEADER_MAP = new Map(IMPORT_FIELDS.flatMap(([k, label, aliases]) => [label, k, ...aliases].map((h) => [key(h), k])));

/** Small CSV parser: quotes, escaped quotes, new lines inside quotes, comma / semicolon / tab, Excel's BOM. */
export function parseCsv(text) {
  const src = text.replace(/^﻿/, '');
  const first = src.split(/\r?\n/, 1)[0] || '';
  const delim = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
}

/** A CSV of the rows that failed or were skipped, with the reason, to fix and import again. */
function downloadProblems(rows, mode) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Row', 'Name', 'Result', 'Reason'].join(',')];
  for (const r of rows.filter((x) => x.action === 'failed' || x.action === 'skipped')) {
    lines.push([r.line, esc(r.name), r.action === 'failed' ? 'Error' : 'Skipped', esc([...(r.errors || []), r.detail, ...(r.warnings || [])].filter(Boolean).join('; '))].join(','));
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv' }));
  a.download = `${mode}-import-problems.csv`;
  a.click();
}

const ACTION = {
  created: ['New', 'bg-emerald-50 text-emerald-700 border-emerald-200', CheckCircle2],
  updated: ['Updated', 'bg-sky-50 text-sky-700 border-sky-200', CheckCircle2],
  skipped: ['Skipped', 'bg-neutral-100 text-neutral-600 border-neutral-200', AlertTriangle],
  failed: ['Error', 'bg-red-50 text-red-700 border-red-200', XCircle],
};

/**
 * Import people from a CSV file (Excel: File > Save As > CSV UTF-8).
 * mode "contacts": accounts + contacts in the shared customer list.
 * mode "leads": new enquiries for one company, with the returning-customer check.
 */
export function ImportPeople({ mode = 'contacts', onClose, onDone }) {
  const toast = useToast();
  const { companies, company, byId } = useCompany();
  const { meta } = useAuth();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [table, setTable] = useState(null);
  const [firm, setFirm] = useState(company?._id || companies[0]?._id);
  const [source, setSource] = useState('');
  const [result, setResult] = useState(null);
  const [onExisting, setOnExisting] = useState('fill');
  const [createAccounts, setCreateAccounts] = useState(true);
  const [busy, setBusy] = useState(false);
  const isLeads = mode === 'leads';
  const sources = byId(firm)?.leadSources || [];

  const parsed = useMemo(() => {
    if (!table) return null;
    const [header, ...body] = table;
    const map = header.map((h) => HEADER_MAP.get(key(h)) || null);
    const rows = body.map((cells) => Object.fromEntries(map.map((k, i) => [k, cells[i] ?? '']).filter(([k]) => k)));
    const examples = rows.filter((r) => /^example row/i.test(r.notes || '')).length;
    return {
      header, map, examples,
      rows: rows.filter((r) => !/^example row/i.test(r.notes || '')),
      unknown: header.filter((_, i) => !map[i]),
      hasName: map.includes('firstName') || map.includes('fullName'),
    };
  }, [table]);

  const pick = async (f) => {
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) return toast('Save the sheet as CSV first: in Excel, File > Save As > CSV UTF-8', 'error');
    setFile(f);
    setResult(null);
    setTable(parseCsv(await f.text()));
  };

  const send = async (dryRun) => {
    setBusy(true);
    try {
      // Large files go in parts of 500 rows; the results are added up.
      const BATCH = 500;
      let out = null;
      for (let i = 0; i < parsed.rows.length; i += BATCH) {
        const part = await api.post(`/import/${mode}`, { rows: parsed.rows.slice(i, i + BATCH), offset: i, dryRun, ...(isLeads ? { firm, source } : { onExisting, createAccounts }) });
        if (!out) out = part;
        else {
          for (const [k, v] of Object.entries(part)) if (typeof v === 'number') out[k] = (out[k] || 0) + v;
          out.rows = [...out.rows, ...part.rows];
        }
      }
      setResult(out);
      if (!dryRun) {
        toast(isLeads ? `${out.created} leads imported` : `${out.created} contacts added, ${out.updated} updated`);
        onDone?.();
      }
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const summary = result && (isLeads
    ? [['New leads', result.created], ['Returning customers', result.returning], ['Skipped (already a lead)', result.duplicates], ['Errors', result.failed]]
    : [['New contacts', result.created], ['Updated', result.updated], ['Skipped', result.unchanged], ['New accounts', result.accountsCreated], ['Errors', result.failed]]);
  const done = result && !result.dryRun;

  return (
    <Drawer open onClose={onClose} width="max-w-3xl" title={isLeads ? 'Import leads' : 'Import contacts'}
      subtitle={isLeads ? 'New enquiries for one company, e.g. an expo list. Each is checked against existing customers.' : 'People you already know, into the shared customer list. Existing people are matched by email or phone.'}
      footer={done ? <button className="btn-primary" onClick={onClose}>Close</button> : <>
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn-outline" disabled={!parsed?.rows.length || !parsed.hasName || busy} onClick={() => send(true)}>Check file</button>
        <button className="btn-primary" disabled={!parsed?.rows.length || !parsed.hasName || busy || !result} title={!result ? 'Check the file first' : ''} onClick={() => send(false)}>
          <Upload size={15} /> Import {parsed?.rows.length || ''} {isLeads ? 'leads' : 'contacts'}
        </button>
      </>}>
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-[13px] text-neutral-700 mb-4">
        <div className="font-semibold text-neutral-900 mb-1">1. Fill in the template</div>
        <p>One person per row. Only <b>First name</b> is required; add an email or phone so the person can be reached. Lists such as Interested in and Tags are separated by semicolons. Buying role: Decision maker, Technical buyer, User, Influencer, Champion or Other. Delete the two example rows.</p>
        <a className="btn-outline btn-sm mt-2 inline-flex" href={TEMPLATE_URL} download><Download size={14} /> Download template (CSV, opens in Excel)</a>
        <div className="font-semibold text-neutral-900 mt-3 mb-1">2. Save it as CSV and upload</div>
        <p>In Excel or Google Sheets: File &gt; Save As (or Download) &gt; CSV UTF-8. Other column names such as Mobile, Designation or Organisation are recognised too. Everyone imported is tagged "imported", so an import is easy to find later.</p>
      </div>

      {isLeads && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Field label="Company these leads are for">
            <select className="input" value={firm} onChange={(e) => { setFirm(e.target.value); setResult(null); }}>
              {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Source, when the file has none">
            <select className="input" value={source} onChange={(e) => { setSource(e.target.value); setResult(null); }}>
              <option value="">Other</option>
              {sources.filter((s) => s !== 'other').map((s) => <option key={s} value={s}>{meta?.sourceLabels?.[s] || s}</option>)}
            </select>
          </Field>
        </div>
      )}

      {!isLeads && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Field label="When the person is already in the CRM">
            <select className="input" value={onExisting} onChange={(e) => { setOnExisting(e.target.value); setResult(null); }}>
              <option value="fill">Fill in their empty details from the file</option>
              <option value="skip">Leave them as they are</option>
            </select>
          </Field>
          <Field label="Company not in the CRM yet">
            <label className="flex items-center gap-2 h-9 text-[13px]"><input type="checkbox" checked={createAccounts} onChange={(e) => { setCreateAccounts(e.target.checked); setResult(null); }} /> Create an account for it</label>
          </Field>
        </div>
      )}

      <input ref={fileRef} type="file" accept=".csv,text/csv,.txt" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <button className="w-full rounded-xl border-2 border-dashed border-neutral-300 hover:border-neutral-500 p-5 text-center text-[13.5px] text-neutral-600"
        onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}>
        <FileSpreadsheet size={22} className="mx-auto mb-1 text-neutral-400" />
        {file ? <><b>{file.name}</b>: {parsed?.rows.length || 0} rows{parsed?.examples ? ` (${parsed.examples} example rows left out)` : ''}. Click to choose another file.</> : 'Click to choose a CSV file, or drop it here'}
      </button>

      {parsed && (
        <div className="mt-4 text-[12.5px]">
          {!parsed.hasName && <div className="text-red-700 mb-2">No "First name" or "Name" column found. Use the template headings.</div>}
          <div className="flex flex-wrap gap-1 mb-1">
            {parsed.header.map((h, i) => <Badge key={i} className={parsed.map[i] ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through'} title={parsed.map[i] ? `Read as ${IMPORT_FIELDS.find(([k]) => k === parsed.map[i])[1]}` : 'Not imported'}>{h}</Badge>)}
          </div>
          {parsed.unknown.length > 0 && <div className="text-neutral-500">Columns crossed out are not imported.</div>}
        </div>
      )}

      {result && (
        <div className="mt-5">
          <div className="font-semibold text-[14px] mb-2">{result.dryRun ? 'Check result: nothing saved yet' : 'Imported'}{result.company ? ` into ${result.company}` : ''}</div>
          <div className="flex flex-wrap gap-2 mb-3">
            {summary.map(([l, n]) => <div key={l} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-[13px]"><b>{n}</b> <span className="text-neutral-500">{l}</span></div>)}
          </div>
          <div className="max-h-[340px] overflow-y-auto rounded-lg border border-neutral-200 divide-y divide-neutral-100 text-[12.5px]">
            {result.rows.map((r) => {
              const [label, cls, Icon] = ACTION[r.action] || ACTION.skipped;
              const notes = [...(r.errors || []), r.detail, ...(r.warnings || [])].filter(Boolean);
              return (
                <div key={r.line} className="flex items-start gap-2 px-3 py-1.5">
                  <span className="text-neutral-400 w-12 shrink-0">Row {r.line}</span>
                  <Badge className={cls}><Icon size={11} className="inline mr-0.5" />{label}</Badge>
                  <span className="font-medium shrink-0">{r.name || '—'}</span>
                  <span className="text-neutral-500">{notes.join(' · ')}</span>
                </div>
              );
            })}
          </div>
          {result.rows.some((r) => r.action === 'failed' || r.action === 'skipped') && (
            <button className="btn-outline btn-sm mt-2" onClick={() => downloadProblems(result.rows, mode)}><Download size={14} /> Download rows that need attention</button>
          )}
          {result.dryRun && result.failed > 0 && <div className="text-[12.5px] text-neutral-600 mt-2">Rows with errors are left out when you import. Fix them in the file and import again; people already imported are skipped.</div>}
        </div>
      )}
    </Drawer>
  );
}
