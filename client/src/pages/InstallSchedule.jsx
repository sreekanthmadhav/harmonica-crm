import { useMemo, useState } from 'react';
import { CalendarClock, CalendarPlus, Copy, Download, ExternalLink, ShieldAlert, ListChecks } from 'lucide-react';
import { PageHeader, PageLoader, Empty, Badge } from '../components/ui.jsx';
import { Kpi } from '../components/Kpi.jsx';
import { useFetch } from '../api/hooks.js';
import { useToast } from '../components/Toast.jsx';

const label = (n) => n.slot?.name || n.name;
const pretty = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—');

/** Google Calendar "add event" link, one hour from the given site-local (IST) time. */
function calendarLink(siteName, n) {
  const [y, m, d] = n.slot.date.split('-').map(Number);
  const [hh, mm] = n.slot.time.split(':').map(Number);
  const pad = (x) => String(x).padStart(2, '0');
  const start = `${y}${pad(m)}${pad(d)}T${pad(hh)}${pad(mm)}00`;
  const e = new Date(Date.UTC(y, m - 1, d, hh + 1, mm));
  const end = `${e.getUTCFullYear()}${pad(e.getUTCMonth() + 1)}${pad(e.getUTCDate())}T${pad(e.getUTCHours())}${pad(e.getUTCMinutes())}00`;
  const by = n.slot.filledBy || {};
  const details = [
    `${n.substationName}, ${n.meter} ${label(n)}`,
    n.slot?.name ? `(On our drawing: ${n.name})` : '',
    n.slot.shutdown ? 'Shutdown approval needed.' : '',
    n.slot.note ? `Note: ${n.slot.note}` : '',
    by.name ? `Contact: ${by.name}${by.designation ? `, ${by.designation}` : ''}${by.phone ? `, ${by.phone}` : ''}` : '',
  ].filter(Boolean).join('\n');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `Install Harmonica meter: ${siteName} ${n.substationName} ${n.meter} (${label(n)})`, dates: `${start}/${end}`, ctz: 'Asia/Kolkata', details, location: `${siteName}, ${n.substationName}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function csv(siteName, nodes) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Site', 'Substation', 'Meter', 'Location', 'Name on drawing', 'Date', 'Time', 'Shutdown approval needed', 'Note', 'Filled by', 'Designation', 'Phone']];
  nodes.forEach((n) => rows.push([siteName, n.substationName, n.meter, label(n), n.name, n.slot?.date, n.slot?.time, n.slot?.shutdown ? 'Yes' : '', n.slot?.note, n.slot?.filledBy?.name, n.slot?.filledBy?.designation, n.slot?.filledBy?.phone]));
  const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${siteName}-install-schedule.csv`;
  a.click();
}

function SiteView({ siteKey }) {
  const { data, loading, error } = useFetch(`/install-schedule/${siteKey}`);
  const toast = useToast();
  const [sub, setSub] = useState('all');
  const nodes = useMemo(() => (data?.nodes || []).filter((n) => sub === 'all' || n.substation === sub), [data, sub]);
  if (loading && !data) return <PageLoader />;
  if (error) return <Empty title="Could not load the schedule" hint={error.message} />;
  const link = `${window.location.origin}${data.link}`;
  const scheduled = nodes.filter((n) => n.slot?.date && n.slot?.time).sort((a, b) => `${a.slot.date}${a.slot.time}`.localeCompare(`${b.slot.date}${b.slot.time}`));
  const waiting = nodes.filter((n) => !(n.slot?.date && n.slot?.time));
  const shutdown = scheduled.filter((n) => n.slot.shutdown);
  const now = new Date().toISOString().slice(0, 16);
  const next = scheduled.find((n) => `${n.slot.date}T${n.slot.time}` >= now);
  const byDate = scheduled.reduce((m, n) => ((m[n.slot.date] ||= []).push(n), m), {});
  const copy = async () => { await navigator.clipboard.writeText(link); toast('Link copied'); };

  return (
    <>
      <div className="card p-4 mb-4">
        <div className="text-[12px] font-semibold tracking-[.1em] uppercase text-neutral-500 mb-1.5">Link for the {data.name} substation in-charges (no sign-in needed)</div>
        <div className="flex flex-wrap gap-2 items-center">
          <code className="text-[12px] bg-neutral-100 rounded px-2 py-1.5 break-all flex-1 min-w-[16rem]">{link}</code>
          <button type="button" className="btn btn-outline btn-sm" onClick={copy}><Copy size={14} /> Copy</button>
          <a className="btn btn-outline btn-sm" href={link} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open</a>
          <button type="button" className="btn btn-dark btn-sm" onClick={() => csv(data.name, data.nodes)}><Download size={14} /> CSV</button>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Kpi accent label="Scheduled" value={`${scheduled.length} / ${nodes.length}`} sub="meter points with date and time" icon={ListChecks} />
        <Kpi label="Waiting for a date" value={waiting.length} sub="not filled in yet" icon={CalendarClock} />
        <Kpi label="Need shutdown approval" value={shutdown.length} sub="of the scheduled points" icon={ShieldAlert} />
        <Kpi label="Next visit" value={next ? pretty(next.slot.date).replace(/,? \d{4}$/, '') : '—'} sub={next ? `${next.slot.time} · ${next.substationName} ${next.meter}` : 'nothing booked ahead'} icon={CalendarPlus} />
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {[{ key: 'all', name: 'All substations' }, ...data.substations].map((s) => (
          <button key={s.key} type="button" onClick={() => setSub(s.key)} className={`chip ${sub === s.key ? 'bg-ink text-white border-ink' : ''}`}>{s.name}</button>
        ))}
      </div>
      {scheduled.length === 0 && <Empty icon={CalendarClock} title="No dates yet" hint="Send the link above to the substation in-charges. Dates appear here as soon as they press Save." />}
      {Object.entries(byDate).map(([d, list]) => (
        <div key={d} className="card mb-4 overflow-hidden">
          <div className="px-4 py-2.5 bg-neutral-100 font-semibold flex justify-between"><span>{pretty(d)}</span><span className="text-neutral-500 font-normal text-[13px]">{list.length} point{list.length > 1 ? 's' : ''}</span></div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead><tr><th className="th">Time</th><th className="th">Substation</th><th className="th">Meter point</th><th className="th">Shutdown</th><th className="th">Note</th><th className="th">Filled by</th><th className="th" /></tr></thead>
              <tbody>
                {list.map((n) => (
                  <tr key={`${n.substation}${n.meter}`} className="border-t border-neutral-100">
                    <td className="td font-semibold">{n.slot.time}</td>
                    <td className="td">{n.substationName}</td>
                    <td className="td"><b>{n.meter}</b> {label(n)}{n.slot?.name && <div className="text-[12px] text-neutral-500">renamed from {n.name}</div>}{n.newCt && <Badge className="ml-1.5 bg-brand-50 text-brand-700">new CT</Badge>}</td>
                    <td className="td">{n.slot.shutdown ? <Badge className="bg-amber-100 text-amber-800">Approval needed</Badge> : <span className="text-neutral-400">No</span>}</td>
                    <td className="td max-w-[16rem]">{n.slot.note || <span className="text-neutral-400">—</span>}</td>
                    <td className="td">{n.slot.filledBy?.name || '—'}{n.slot.filledBy?.phone && <div className="text-[12px] text-neutral-500"><a href={`tel:${n.slot.filledBy.phone}`}>{n.slot.filledBy.phone}</a></div>}</td>
                    <td className="td text-right"><a className="btn btn-outline btn-sm whitespace-nowrap" href={calendarLink(data.name, n)} target="_blank" rel="noreferrer"><CalendarPlus size={14} /> Add to calendar</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      {waiting.length > 0 && (
        <div className="card p-4">
          <div className="font-semibold mb-2">Waiting for a date ({waiting.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {waiting.map((n) => <span key={`${n.substation}${n.meter}`} className="chip">{n.substationName.replace(' Substation', '')} · {n.meter} {label(n)}</span>)}
          </div>
        </div>
      )}
    </>
  );
}

export default function InstallSchedule() {
  const { data, loading } = useFetch('/install-schedule');
  const sites = data?.data || [];
  const [site, setSite] = useState(null);
  const current = site || sites[0]?.key;
  return (
    <div>
      <PageHeader kicker="Deliver" title="Install schedule" subtitle="Dates and times customer site teams gave for installing each meter point. Add any visit to your calendar in one click." />
      {loading && !data ? <PageLoader /> : (
        <>
          {sites.length > 1 && (
            <div className="flex gap-2 mb-4">{sites.map((s) => <button key={s.key} type="button" onClick={() => setSite(s.key)} className={`chip ${current === s.key ? 'bg-ink text-white border-ink' : ''}`}>{s.name} ({s.scheduled}/{s.total})</button>)}</div>
          )}
          {current ? <SiteView key={current} siteKey={current} /> : <Empty title="No sites set up" />}
        </>
      )}
    </div>
  );
}
