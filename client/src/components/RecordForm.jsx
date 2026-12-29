import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useFetch } from '../api/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { useToast } from './Toast.jsx';
import { Drawer, Field } from './ui.jsx';
import { titleCase, personName } from '../lib/format.js';

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, path, value) {
  const keys = path.split('.');
  const out = { ...obj };
  let cur = out;
  keys.slice(0, -1).forEach((k) => {
    cur[k] = { ...(cur[k] || {}) };
    cur = cur[k];
  });
  cur[keys.at(-1)] = value;
  return out;
}
const idOf = (v) => (v && typeof v === 'object' ? v._id : v);
const toDateInput = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '');

/** Loads a reference list (users, accounts, products...) once per form. */
function RefSelect({ source, value, onChange, filter, placeholder = 'Select…' }) {
  const paths = { user: '/users', account: '/accounts', contact: '/contacts', product: '/products', campaign: '/campaigns', company: '/companies' };
  const { data } = useFetch(paths[source], { limit: 500, sort: source === 'user' ? 'name' : 'name', ...(filter || {}) });
  const items = data?.data || [];
  return (
    <select className="input" value={idOf(value) || ''} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{placeholder}</option>
      {items.filter((i) => source !== 'user' || i.active !== false).map((i) => (
        <option key={i._id} value={i._id}>{source === 'contact' ? personName(i) : i.name}{source === 'user' && i.title ? ` · ${i.title}` : ''}</option>
      ))}
    </select>
  );
}

function MultiChips({ options, value = [], onChange }) {
  const ids = (value || []).map((v) => (v && typeof v === 'object' ? v._id : v));
  const toggle = (o) => onChange(ids.includes(o) ? ids.filter((x) => x !== o) : [...ids, o]);
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const o = typeof opt === 'object' ? opt.value : opt;
        const label = typeof opt === 'object' ? opt.label : opt;
        return <button type="button" key={o} onClick={() => toggle(o)} className={`chip ${ids.includes(o) ? 'bg-ink text-white border-ink' : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400'}`}>{label}</button>;
      })}
    </div>
  );
}

export function FieldInput({ field, value, onChange, values }) {
  const { meta } = useAuth();
  const company = useCompany();
  const options = typeof field.options === 'function' ? field.options(meta, company, values) : field.options;
  switch (field.type) {
    case 'textarea':
      return <textarea className="input" rows={field.rows || 3} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />;
    case 'select':
      return (
        <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {!field.required && <option value="">—</option>}
          {(options || []).map((o) => {
            const v = typeof o === 'object' ? o.value ?? o.key : o;
            const l = typeof o === 'object' ? o.label : titleCase(o);
            return <option key={v} value={v}>{l}</option>;
          })}
        </select>
      );
    case 'multi':
      return <MultiChips options={options || []} value={value || []} onChange={onChange} />;
    case 'checklist':
      return (
        <div className="rounded-lg border border-neutral-200 divide-y divide-neutral-100">
          {(options || []).map((o) => {
            const on = o.included || (value || []).includes(o.value);
            return (
              <label key={o.value} className={`flex items-start gap-3 px-3 py-2 ${o.included ? 'opacity-60' : 'cursor-pointer hover:bg-neutral-50'}`}>
                <input type="checkbox" className="h-4 w-4 mt-0.5 accent-brand-600" checked={on} disabled={o.included}
                  onChange={(e) => onChange(e.target.checked ? [...(value || []), o.value] : (value || []).filter((x) => x !== o.value))} />
                <span className="min-w-0">
                  <span className="block text-sm text-neutral-800">{o.label}{o.included && <span className="ml-2 text-[11px] text-neutral-500">already in their role</span>}</span>
                  {o.hint && <span className="block text-[12px] text-neutral-500">{o.hint}</span>}
                </span>
              </label>
            );
          })}
        </div>
      );
    case 'tags':
      return <input className="input" value={(value || []).join(', ')} onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} placeholder="comma, separated" />;
    case 'checkbox':
      return (
        <span className="flex items-center gap-2 h-9">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
          <span className="text-sm text-neutral-700">{field.checkboxLabel || field.label}</span>
        </span>
      );
    case 'date':
      return <input type="date" className="input" value={toDateInput(value)} onChange={(e) => onChange(e.target.value || null)} />;
    case 'datetime':
      return <input type="datetime-local" className="input" value={value ? new Date(new Date(value).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} />;
    case 'number':
      return <input type="number" className="input" value={value ?? ''} min={field.min} max={field.max} step={field.step || 'any'} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} placeholder={field.placeholder} />;
    case 'ref':
      return <RefSelect source={field.source} value={value} onChange={onChange} filter={field.filter?.(values)} placeholder={field.placeholder} />;
    default:
      return <input type={field.type || 'text'} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} required={field.required} />;
  }
}

/** Turn the { custom: 'lead' } placeholder into the record company's own fields, stored under details.<key>. */
export function expandFields(fields, company, values) {
  return fields.flatMap((f) => {
    if (!f.custom) return [f];
    const co = values?.firm ? company.byId(values.firm) : company.company;
    const defs = co?.fields?.[f.custom] || [];
    if (!defs.length) return [];
    return [
      { section: f.title || 'Details' },
      ...defs.map((d) => ({ name: `details.${d.key}`, label: d.label, type: d.type === 'text' ? undefined : d.type, options: d.options, hint: d.hint, checkboxLabel: d.checkboxLabel, half: d.type !== 'multi' })),
    ];
  });
}

export function RecordForm({ fields: rawFields, values, setValues, errors = {} }) {
  const { can } = useAuth();
  const company = useCompany();
  const fields = expandFields(rawFields, company, values);
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-4">
      {fields.map((f, i) => {
        if (f.section) return <div key={`s${i}`} className="col-span-2 kicker pt-2 border-t border-neutral-100 first:border-0 first:pt-0">{f.section}</div>;
        if (f.hidden?.(values, { can, company })) return null;
        return (
          <Field key={f.name} label={f.type === 'checkbox' ? null : `${f.label}${f.required ? ' *' : ''}`} hint={f.hint} error={errors[f.name]} className={f.half ? 'col-span-1' : 'col-span-2'}>
            <FieldInput field={f} value={getPath(values, f.name)} values={values} onChange={(v) => setValues((s) => setPath(s, f.name, v))} />
          </Field>
        );
      })}
    </div>
  );
}

/**
 * Drawer that creates (record = null) or edits a record through the REST API.
 */
export function RecordDrawer({ open, onClose, title, endpoint, fields, record, defaults = {}, onSaved, transform }) {
  const toast = useToast();
  const initial = useMemo(() => {
    if (!record) return { ...defaults };
    const v = { ...record };
    for (const f of fields) {
      if (f.type === 'ref') {
        const cur = getPath(v, f.name);
        if (cur && typeof cur === 'object') Object.assign(v, setPath(v, f.name, cur._id));
      }
    }
    return v;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record, open]);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setValues(initial);
    setErrors({});
  }, [initial]);

  const save = async (e) => {
    e?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const body = {};
      for (const f of fields) if (f.name) Object.assign(body, setPath(body, f.name, getPath(values, f.name)));
      // Company-specific fields: keep every answer in details, including ones from another company's form.
      if (fields.some((f) => f.custom)) body.details = { ...(values.details || {}) };
      const payload = transform ? transform(body, values) : body;
      const saved = record?._id ? await api.patch(`${endpoint}/${record._id}`, payload) : await api.post(endpoint, payload);
      toast(record?._id ? 'Saved' : 'Created');
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setErrors(err.details || {});
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : record?._id ? 'Save changes' : 'Create'}</button>
        </>
      }
    >
      <form onSubmit={save}>
        <RecordForm fields={fields} values={values} setValues={setValues} errors={errors} />
        <button type="submit" className="hidden" />
      </form>
    </Drawer>
  );
}
