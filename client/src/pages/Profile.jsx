import { useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Avatar, Badge, Field, PageHeader, Section } from '../components/ui.jsx';
import { ROLE_STYLE } from '../lib/constants.js';

export default function Profile() {
  const { user, session } = useAuth();
  const toast = useToast();
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const save = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast('Passwords do not match', 'error');
    try {
      await api.post('/auth/change-password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast('Password changed');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile" />
      <Section className="mb-4">
        <div className="flex items-center gap-4">
          <Avatar user={user} size={56} />
          <div>
            <div className="text-lg font-semibold">{user.name}</div>
            <div className="text-sm text-neutral-500">{user.email}</div>
            <div className="mt-1.5 flex gap-2"><Badge className={ROLE_STYLE[user.role]}>{session.role.label}</Badge><span className="text-[12.5px] text-neutral-500">{session.role.description}</span></div>
          </div>
        </div>
      </Section>
      <Section title="Change password">
        <form onSubmit={save} className="space-y-3 max-w-sm">
          <Field label="Current password"><input type="password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
          <Field label="New password" hint="At least 8 characters"><input type="password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
          <Field label="Confirm new password"><input type="password" className="input" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
          <button className="btn-primary">Update password</button>
        </form>
      </Section>
    </div>
  );
}
