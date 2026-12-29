import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, Clock, Forward } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import { Avatar, Badge, Empty, PageHeader, PageLoader, Tabs, FilterChips } from '../components/ui.jsx';
import { ACTIVITY_ICON } from '../components/Timeline.jsx';
import { activityFields } from '../lib/schemas.js';
import Radar from './Radar.jsx';
import { dateTime, relative, titleCase, personName } from '../lib/format.js';

const PRIORITY = { high: 'bg-red-50 text-red-700 border-red-200', low: 'bg-neutral-50 text-neutral-500 border-neutral-200' };

export default function Activities() {
  const { session } = useAuth();
  const [tab, setTab] = useState('today');
  const [owner, setOwner] = useState(session.role.scope === 'own' ? '' : 'me');
  const [type, setType] = useState('');
  const [editing, setEditing] = useState(null);
  const params = { type, limit: 200, tzOffset: new Date().getTimezoneOffset(), ...(tab === 'asked' ? { asked: 'me', sort: 'dueAt' } : { owner }), ...(tab === 'done' ? { done: true, sort: '-completedAt' } : tab === 'asked' ? {} : { due: tab }) };
  const { data, loading, reload } = useFetch(tab === 'attention' ? null : '/activities', params);

  const toggle = async (a) => {
    await api.patch(`/activities/${a._id}`, { done: !a.done });
    reload();
  };

  const rows = data?.data || [];
  return (
    <div>
      <PageHeader kicker="Sell" title="My day" subtitle="Your calls, visits and follow-ups. Logging a call on a lead or deal sets the next one here for you."
        actions={<button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> New task</button>} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overdue', label: 'Overdue' }, { value: 'today', label: 'Today' }, { value: 'upcoming', label: 'Week plan' }, { value: 'asked', label: 'Asked of others' }, { value: 'done', label: 'Done' }, { value: 'attention', label: 'Needs attention' }]} />
        {tab !== 'attention' && <div className="flex gap-3 mb-4">
          <FilterChips value={type} onChange={setType} allLabel="All types" options={['call', 'meeting', 'site_visit', 'demo', 'task'].map((t) => ({ value: t, label: titleCase(t) }))} />
          {session.role.scope !== 'own' && tab !== 'asked' && <FilterChips value={owner} onChange={setOwner} allLabel={session.role.scope === 'team' ? 'Team' : 'Everyone'} options={[{ value: 'me', label: 'Mine' }]} />}
        </div>}
      </div>
      {tab === 'attention' ? <Radar embedded /> : <div className="card">
        {loading && !data ? <PageLoader /> : rows.length ? rows.map((a, i) => {
          const Icon = ACTIVITY_ICON[a.type] || Clock;
          const late = !a.done && a.dueAt && new Date(a.dueAt) < new Date();
          const rel = a.deal ? { to: `/deals/${a.deal._id}`, label: a.deal.name } : a.lead ? { to: `/leads/${a.lead._id}`, label: `${personName(a.lead)} · ${a.lead.company || ''}` } : a.account ? { to: `/accounts/${a.account._id}`, label: a.account.name } : a.contact ? { to: `/contacts/${a.contact._id}`, label: personName(a.contact) } : null;
          const day = ['upcoming', 'asked'].includes(tab) ? dayLabel(a.dueAt) : null;
          const newDay = day && day !== dayLabel(rows[i - 1]?.dueAt, i === 0);
          const mine = String(a.owner?._id) === String(session.user?._id);
          return (
            <Fragment key={a._id}>
            {newDay && <div className="px-4 pt-3 pb-1.5 text-[12px] font-semibold text-neutral-500 bg-neutral-50 border-b border-neutral-100">{day}</div>}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100 last:border-0 hover:bg-neutral-50 group">
              <button onClick={() => toggle(a)} className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${a.done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-neutral-300 hover:border-ink'}`}>{a.done && <Check size={13} strokeWidth={3} />}</button>
              <div className="h-8 w-8 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0"><Icon size={15} className="text-neutral-600" /></div>
              <button className="flex-1 min-w-0 text-left" onClick={() => setEditing(a)}>
                <div className={`text-sm font-medium truncate ${a.done ? 'line-through text-neutral-400' : ''}`}>{a.subject}</div>
                <div className="text-[12px] text-neutral-500 truncate">{titleCase(a.type)}{a.system && !a.handoff && ' · automated'}{a.notes && ` · ${a.notes}`}</div>
                {a.handoff && a.requestedBy && (
                  <div className="mt-1 inline-flex items-center gap-1 text-[11.5px] rounded-full px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <Forward size={11} />{tab === 'asked' || !mine ? `${a.owner?.name || 'Someone'} to call · asked by ${mine ? 'you' : a.requestedBy.name}` : `Asked by ${a.requestedBy.name}`}
                  </div>
                )}
              </button>
              {rel && <Link to={rel.to} className="hidden md:block text-[12.5px] text-neutral-600 hover:text-brand-700 truncate max-w-[260px]">{rel.label}</Link>}
              {a.priority !== 'normal' && <Badge className={PRIORITY[a.priority]}>{a.priority}</Badge>}
              <span className={`text-[12px] w-28 text-right ${late ? 'text-brand-600 font-medium' : 'text-neutral-500'}`} title={dateTime(a.dueAt)}>{a.done ? relative(a.completedAt) : a.dueAt ? relative(a.dueAt) : '—'}</span>
              <Avatar user={a.owner} size={24} />
            </div>
            </Fragment>
          );
        }) : <Empty title={tab === 'overdue' ? 'Nothing overdue' : tab === 'asked' ? 'No calls waiting on others' : 'No activities'} hint={tab === 'asked' ? 'When you hand a call to your manager, the technical team, the CTO or the CEO from Log call, it waits here until they make it.' : 'Nice work. Plan the next touchpoint from any lead or deal.'} />}
      </div>}
      <RecordDrawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? 'Edit activity' : 'New activity'} endpoint="/activities" fields={activityFields} record={editing?._id ? editing : null} defaults={{ type: 'call', priority: 'normal', dueAt: new Date(Date.now() + 3600_000).toISOString() }} onSaved={reload}
        transform={(b) => { ['lead', 'deal', 'account', 'contact'].forEach((k) => delete b[k]); return b; }} />
    </div>
  );
}

/** "Today", "Tomorrow", "Thursday 31 Dec": headings for the week plan. */
function dayLabel(d, first = false) {
  if (first) return null;
  if (!d) return 'No date';
  const x = new Date(d);
  const t = new Date();
  const days = Math.round((new Date(x.getFullYear(), x.getMonth(), x.getDate()) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 0) return 'Overdue';
  return x.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
}
