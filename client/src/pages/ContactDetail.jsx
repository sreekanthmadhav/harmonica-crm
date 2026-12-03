import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Pencil, Trash2, Phone, MessageCircle, Mail } from 'lucide-react';
import { useFetch } from '../api/hooks.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RecordDrawer } from '../components/RecordForm.jsx';
import { Avatar, Badge, InfoRow, PageHeader, PageLoader, Section, Empty } from '../components/ui.jsx';
import Timeline from '../components/Timeline.jsx';
import { contactFields } from '../lib/schemas.js';
import { titleCase } from '../lib/format.js';

export default function ContactDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { can } = useAuth();
  const { data: c, loading, reload } = useFetch(`/contacts/${id}`);
  const [edit, setEdit] = useState(false);
  if (loading && !c) return <PageLoader />;
  if (!c) return <Empty title="Contact not found" />;
  const remove = async () => {
    if (!window.confirm('Delete this contact?')) return;
    await api.del(`/contacts/${id}`);
    nav('/contacts');
  };
  return (
    <div>
      <PageHeader back={{ to: '/contacts', label: 'Contacts' }} title={c.name} subtitle={[c.title, c.account?.name].filter(Boolean).join(' at ')}
        actions={<>
          {can('contacts', 'delete') && <button className="btn-ghost" onClick={remove}><Trash2 size={15} /></button>}
          {can('contacts', 'update') && <button className="btn-outline" onClick={() => setEdit(true)}><Pencil size={15} /> Edit</button>}
        </>} />
      <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
        <Section title="Details">
          <div className="flex gap-2 mb-3">
            {c.phone && <a href={`tel:${c.phone}`} className="btn-outline btn-sm flex-1"><Phone size={14} /> Call</a>}
            {(c.whatsapp || c.phone) && <a href={`https://wa.me/${(c.whatsapp || c.phone).replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm flex-1"><MessageCircle size={14} /> WhatsApp</a>}
            {c.email && <a href={`mailto:${c.email}`} className="btn-outline btn-sm flex-1"><Mail size={14} /> Email</a>}
          </div>
          <InfoRow label="Account">{c.account && <Link className="text-brand-700 hover:underline" to={`/accounts/${c.account._id}`}>{c.account.name}</Link>}</InfoRow>
          <InfoRow label="Buying role"><Badge>{titleCase(c.decisionRole)}</Badge></InfoRow>
          <InfoRow label="Department">{c.department}</InfoRow>
          <InfoRow label="Email">{c.email}</InfoRow>
          <InfoRow label="Phone">{c.phone}</InfoRow>
          <InfoRow label="WhatsApp">{c.whatsapp}</InfoRow>
          <InfoRow label="LinkedIn">{c.linkedin && <a className="text-brand-700 hover:underline" href={c.linkedin} target="_blank" rel="noreferrer">Profile</a>}</InfoRow>
          <InfoRow label="Opt-in">{['email', 'whatsapp'].filter((k) => c.consent?.[k]).join(', ')}</InfoRow>
          <InfoRow label="Owner">{c.owner && <span className="inline-flex items-center gap-2"><Avatar user={c.owner} size={20} />{c.owner.name}</span>}</InfoRow>
          {c.notes && <p className="text-sm text-neutral-600 mt-3 whitespace-pre-line">{c.notes}</p>}
        </Section>
        <Timeline kind="contact" id={id} refs={{ contact: id, account: c.account?._id }} to={c} />
      </div>
      <RecordDrawer open={edit} onClose={() => setEdit(false)} title="Edit contact" endpoint="/contacts" fields={contactFields} record={c} onSaved={reload} />
    </div>
  );
}
