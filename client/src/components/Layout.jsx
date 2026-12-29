import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users2, Building2, Contact2, KanbanSquare, CheckSquare, Repeat, Package, Megaphone,
  Workflow, Send, ShieldCheck, Plug, Search, LogOut, Menu, X, KeyRound, Briefcase, Radar, BookUser, ScrollText, CalendarClock, UsersRound,
} from 'lucide-react';
import Bell from './Bell.jsx';
import CompanySwitcher from './CompanySwitcher.jsx';
import { useCompany } from '../context/CompanyContext.jsx';
import { PageLoader } from './ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo, PhaseWaves } from './Brand.jsx';
import { Avatar, Badge } from './ui.jsx';
import { api } from '../api/client.js';
import { useDebounced, useFetch } from '../api/hooks.js';
import { ROLE_STYLE } from '../lib/constants.js';

const NAV = [
  { group: 'Sell', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, res: 'dashboard', end: true },
    { to: '/activities', label: 'My day', icon: CheckSquare, res: 'activities', badge: 'radar' },
    { to: '/leads', label: 'Leads', icon: Users2, res: 'leads' },
    { to: '/deals', label: 'Pipeline', icon: KanbanSquare, res: 'deals' },
    { to: '/accounts', label: 'Accounts', icon: Building2, res: 'accounts' },
    { to: '/contacts', label: 'Contacts', icon: Contact2, res: 'contacts' },
    { to: '/scripts', label: 'Call scripts', icon: ScrollText, res: 'scripts' },
    { to: '/team-check', label: 'Team check', icon: UsersRound, res: 'activities', managers: true },
  ] },
  { group: 'Grow', items: [
    { to: '/install-schedule', label: 'Install schedule', icon: CalendarClock, res: 'deals' },
    { to: '/subscriptions', label: 'Subscriptions', icon: Repeat, res: 'subscriptions' },
    { to: '/campaigns', label: 'Campaigns', icon: Megaphone, res: 'campaigns' },
    { to: '/automations', label: 'Automations', icon: Workflow, res: 'automations' },
    { to: '/messages', label: 'Messages', icon: Send, res: 'messages' },
    { to: '/profiles', label: 'Customer profiles', icon: BookUser, res: 'companies' },
    { to: '/products', label: 'Products & services', icon: Package, res: 'products' },
  ] },
  { group: 'Admin', items: [
    { to: '/companies', label: 'Companies', icon: Briefcase, res: 'companies', action: 'update' },
    { to: '/team', label: 'Team & roles', icon: ShieldCheck, res: 'users' },
    { to: '/integrations', label: 'Integrations', icon: Plug, res: 'integrations' },
  ] },
];

const KIND_PATH = { lead: '/leads', account: '/accounts', contact: '/contacts', deal: '/deals' };

function GlobalSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const dq = useDebounced(q, 250);
  const nav = useNavigate();
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (dq.length < 2) return setResults([]);
    api.get('/search', { q: dq }).then((r) => setResults(r.results)).catch(() => {});
  }, [dq]);
  return (
    <div className="relative w-full max-w-md">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search leads, accounts, deals…"
        className="input pl-9 pr-12 bg-neutral-100 border-transparent focus:bg-white"
      />
      <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-neutral-400 border border-neutral-300 rounded px-1.5 py-0.5 hidden sm:block">Ctrl K</kbd>
      {open && results.length > 0 && (
        <div className="absolute z-40 mt-1.5 w-full card shadow-pop py-1.5 max-h-96 overflow-auto">
          {results.map((r) => (
            <button key={`${r.kind}${r.id}`} onMouseDown={() => { nav(`${KIND_PATH[r.kind]}/${r.id}`); setQ(''); setOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-neutral-50 text-left">
              <Badge>{r.kind}</Badge>
              <span className="font-medium truncate">{r.title}</span>
              <span className="text-neutral-400 text-[13px] truncate ml-auto">{r.subtitle}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, session, can, logout } = useAuth();
  const { current, loaded, company } = useCompany();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  // Refreshes when the company or the page changes, so the badge follows the work.
  const radar = useFetch(loaded && can('dashboard', 'read') ? '/attention' : null, { c: current }, [pathname]);
  const radarCount = radar.data?.total || 0;

  const sidebar = (
    <aside className="flex flex-col h-full bg-ink text-neutral-300 w-[240px]">
      <div className="px-5 pt-5 pb-4"><Logo light /></div>
      {company && <div className="mx-5 -mt-1 mb-3 text-[11px] text-neutral-400 flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: company.brandColor }} />Working in <span className="text-white font-medium">{company.shortName || company.name}</span></div>}
      <PhaseWaves className="h-3 mx-5 opacity-80" />
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin">
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(i.res, i.action || 'read') && (!i.managers || session?.role?.scope !== 'own'));
          if (!items.length) return null;
          return (
            <div key={g.group}>
              <div className="px-2 mb-1.5 text-[10.5px] font-semibold tracking-[.16em] uppercase text-neutral-500">{g.group}</div>
              {items.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `group flex items-center gap-3 rounded-lg px-2.5 h-9 text-[13.5px] transition ${isActive ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white'}`}>
                  {({ isActive }) => (<><Icon size={17} className={isActive ? 'text-brand-500' : 'text-neutral-500 group-hover:text-neutral-300'} />{label}
                    {badge === 'radar' && radarCount > 0 && <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-brand-600 text-white text-[11px] font-semibold grid place-items-center tabular-nums">{radarCount > 99 ? '99+' : radarCount}</span>}</>)}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <Avatar user={user} size={32} />
          <div className="min-w-0">
            <div className="text-[13px] text-white font-medium truncate">{user?.name}</div>
            <div className="text-[11.5px] text-neutral-500 truncate">{session?.role?.label}</div>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="h-screen flex overflow-hidden">
      <div className="hidden lg:block shrink-0">{sidebar}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative">{sidebar}</div>
          <button className="absolute top-4 left-[252px] text-white" onClick={() => setMobileOpen(false)}><X /></button>
        </div>
      )}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 shrink-0 bg-white border-b border-neutral-200 flex items-center gap-3 px-4 lg:px-6">
          <button className="lg:hidden p-1.5 -ml-1.5" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <CompanySwitcher />
          <GlobalSearch />
          <div className="ml-auto"><Bell /></div>
          <div className="relative">
            <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-neutral-100">
              <Avatar user={user} size={28} />
              <span className="hidden md:block text-sm font-medium">{user?.name?.split(' ')[0]}</span>
              <Badge className={ROLE_STYLE[user?.role]}>{user?.role?.toUpperCase()}</Badge>
            </button>
            {menu && (
              <div className="absolute right-0 mt-1.5 w-56 card shadow-pop py-1.5 z-40" onMouseLeave={() => setMenu(false)}>
                <div className="px-3 py-2 border-b border-neutral-100 mb-1">
                  <div className="font-medium text-sm">{user?.name}</div>
                  <div className="text-[12px] text-neutral-500">{user?.email}</div>
                </div>
                <Link to="/profile" onClick={() => setMenu(false)} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-neutral-50"><KeyRound size={15} /> Profile & password</Link>
                <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-neutral-50 text-brand-700"><LogOut size={15} /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6">{loaded ? <Outlet key={current} /> : <PageLoader />}</div>
        </main>
      </div>
    </div>
  );
}
