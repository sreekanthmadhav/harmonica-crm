import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { PageLoader, Empty } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Leads from './pages/Leads.jsx';
import Radar from './pages/Radar.jsx';
import Profiles from './pages/Profiles.jsx';
import Scripts from './pages/Scripts.jsx';
import LeadDetail from './pages/LeadDetail.jsx';
import Accounts from './pages/Accounts.jsx';
import AccountDetail from './pages/AccountDetail.jsx';
import Contacts from './pages/Contacts.jsx';
import ContactDetail from './pages/ContactDetail.jsx';
import Deals from './pages/Deals.jsx';
import DealDetail from './pages/DealDetail.jsx';
import Activities from './pages/Activities.jsx';
import Subscriptions from './pages/Subscriptions.jsx';
import Products from './pages/Products.jsx';
import Campaigns from './pages/Campaigns.jsx';
import Automations from './pages/Automations.jsx';
import Messages from './pages/Messages.jsx';
import Team from './pages/Team.jsx';
import TeamCheck from './pages/TeamCheck.jsx';
import Integrations from './pages/Integrations.jsx';
import Profile from './pages/Profile.jsx';
import Companies from './pages/Companies.jsx';
import InstallSchedule from './pages/InstallSchedule.jsx';
import PublicSchedule from './pages/PublicSchedule.jsx';
import { ShieldOff } from 'lucide-react';

function Guard({ res, children }) {
  const { can } = useAuth();
  if (!can(res, 'read')) return <Empty icon={ShieldOff} title="No access" hint="Your role does not include this area. Ask an admin if you need it." />;
  return children;
}

export default function App() {
  const { session, ready } = useAuth();
  const { pathname } = useLocation();
  // Customer-facing link: works without signing in.
  if (pathname.startsWith('/schedule/')) {
    return (
      <Routes>
        <Route path="/schedule/:site" element={<PublicSchedule />} />
      </Routes>
    );
  }
  if (!ready) return <PageLoader />;
  if (!session) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }
  const g = (res, el) => <Guard res={res}>{el}</Guard>;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={g('dashboard', <Dashboard />)} />
        <Route path="radar" element={g('dashboard', <Radar />)} />
        <Route path="profiles" element={g('companies', <Profiles />)} />
        <Route path="scripts" element={g('scripts', <Scripts />)} />
        <Route path="leads" element={g('leads', <Leads />)} />
        <Route path="leads/:id" element={g('leads', <LeadDetail />)} />
        <Route path="accounts" element={g('accounts', <Accounts />)} />
        <Route path="accounts/:id" element={g('accounts', <AccountDetail />)} />
        <Route path="contacts" element={g('contacts', <Contacts />)} />
        <Route path="contacts/:id" element={g('contacts', <ContactDetail />)} />
        <Route path="deals" element={g('deals', <Deals />)} />
        <Route path="deals/:id" element={g('deals', <DealDetail />)} />
        <Route path="activities" element={g('activities', <Activities />)} />
        <Route path="subscriptions" element={g('subscriptions', <Subscriptions />)} />
        <Route path="products" element={g('products', <Products />)} />
        <Route path="campaigns" element={g('campaigns', <Campaigns />)} />
        <Route path="automations" element={g('automations', <Automations />)} />
        <Route path="messages" element={g('messages', <Messages />)} />
        <Route path="team" element={g('users', <Team />)} />
        <Route path="team-check" element={g('activities', <TeamCheck />)} />
        <Route path="integrations" element={g('integrations', <Integrations />)} />
        <Route path="profile" element={<Profile />} />
        <Route path="companies" element={g('companies', <Companies />)} />
        <Route path="install-schedule" element={g('deals', <InstallSchedule />)} />
        <Route path="login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Empty title="Page not found" />} />
      </Route>
    </Routes>
  );
}
