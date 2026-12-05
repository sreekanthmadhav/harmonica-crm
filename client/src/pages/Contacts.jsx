import { useState } from 'react';
import ListPage from '../components/ListPage.jsx';
import { ImportPeople } from '../components/ImportPeople.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { contactFields } from '../lib/schemas.js';
import { OwnerCell, Badge } from '../components/ui.jsx';
import { titleCase } from '../lib/format.js';
import { Mail, MessageCircle, Upload } from 'lucide-react';

export default function Contacts() {
  const { can } = useAuth();
  const [importing, setImporting] = useState(null);
  return (
    <>
    <ListPage
      extraActions={(reload) => can('contacts', 'create') && <button className="btn-outline" onClick={() => setImporting(() => reload)}><Upload size={15} /> Import</button>}
      title="Contacts"
      kicker="Sell"
      subtitle="Decision makers, engineers and champions at your accounts"
      endpoint="/contacts"
      companyColumn={false}
      resource="contacts"
      createLabel="New contact"
      fields={contactFields}
      defaults={{ decisionRole: 'other', consent: { email: true, whatsapp: false } }}
      linkTo={(r) => `/contacts/${r._id}`}
      filters={[{ key: 'decisionRole', label: 'Buying role', options: ['economic_buyer', 'technical_buyer', 'user', 'influencer', 'champion', 'other'].map((v) => ({ value: v, label: titleCase(v) })) }]}
      columns={[
        { key: 'name', label: 'Name', render: (r) => <div><div className="font-medium">{r.name}</div><div className="text-[12px] text-neutral-500">{r.title}</div></div>, csv: (r) => r.name },
        { key: 'account', label: 'Account', render: (r) => r.account?.name || '—', csv: (r) => r.account?.name },
        { key: 'decisionRole', label: 'Buying role', render: (r) => <Badge>{titleCase(r.decisionRole)}</Badge>, csv: (r) => r.decisionRole },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'consent', label: 'Opt-in', render: (r) => <span className="flex gap-1.5 text-neutral-400">{r.consent?.email && <Mail size={14} className="text-emerald-600" />}{r.consent?.whatsapp && <MessageCircle size={14} className="text-emerald-600" />}</span>, csv: (r) => Object.entries(r.consent || {}).filter(([, v]) => v).map(([k]) => k).join(' ') },
        { key: 'owner', label: 'Owner', render: (r) => <OwnerCell user={r.owner} />, csv: (r) => r.owner?.name },
      ]}
    />
    {importing && <ImportPeople mode="contacts" onClose={() => setImporting(null)} onDone={importing} />}
    </>
  );
}
