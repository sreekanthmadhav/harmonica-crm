import { useState } from 'react';
import { ArrowRight, Activity, Radio, Gauge, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo, PhaseWaves } from '../components/Brand.jsx';

const DEMO = [
  ['Director', 'director@harmonica.local'],
  ['Admin', 'admin@harmonica.local'],
  ['BDM', 'bdm@harmonica.local'],
  ['Sales', 'sales@harmonica.local'],
  ['Marketing', 'marketing@harmonica.local'],
  ['Customer success', 'support@harmonica.local'],
];
const showDemo = import.meta.env.VITE_SHOW_DEMO_LOGINS !== 'false';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e, creds) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(creds?.email || email, creds?.password || password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden lg:flex flex-col justify-between bg-ink text-white p-12 relative overflow-hidden">
        <Logo light />
        <div className="relative z-10 max-w-lg">
          <div className="kicker !text-brand-500 mb-4">Kabani Tech · Harmonica Energy · OneIQ · Eventribe</div>
          <h1 className="text-[44px] leading-[1.05] font-bold tracking-tight">One CRM for every company.<br /><span className="text-neutral-500">Every product, every deal.</span></h1>
          <p className="text-neutral-400 mt-5 text-[15px] leading-relaxed">Switch between companies from the top bar. Each has its own products, services and pipeline, with WhatsApp and email follow-ups that run on their own.</p>
          <div className="grid grid-cols-2 gap-3 mt-9">
            {[[Gauge, 'Pipeline per company', 'Its own stages for each business'], [Radio, 'Products, plans & services', 'One-time value and MRR together'], [Activity, 'Automated follow-ups', 'Email, WhatsApp, social'], [Sparkles, 'Role & company access', 'Who sees which company']].map(([Icon, t, s]) => (
              <div key={t} className="rounded-xl border border-white/10 bg-white/[.03] p-4">
                <Icon size={18} className="text-brand-500 mb-2" />
                <div className="text-sm font-medium">{t}</div>
                <div className="text-[12.5px] text-neutral-500">{s}</div>
              </div>
            ))}
          </div>
        </div>
        <PhaseWaves className="absolute left-0 right-0 bottom-10 h-24 opacity-70" />
        <div className="text-[12px] text-neutral-600 relative z-10">© Kabani Tech Pvt Ltd · kabanitech.com</div>
      </div>

      <div className="flex items-center justify-center p-6 bg-white">
        <div className="w-full max-w-sm">
          <Logo className="lg:hidden mb-10" />
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="text-sm text-neutral-500 mt-1">Use your work email.</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block"><span className="label">Email</span><input className="input h-10" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required /></label>
            <label className="block"><span className="label">Password</span><input className="input h-10" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
            {error && <div className="text-sm text-brand-700 bg-brand-50 border border-brand-100 rounded-lg px-3 py-2">{error}</div>}
            <button className="btn-primary w-full h-10" disabled={busy}>{busy ? 'Signing in…' : <>Sign in <ArrowRight size={16} /></>}</button>
          </form>
          {showDemo && (
            <div className="mt-9">
              <div className="text-[11px] font-semibold tracking-[.14em] uppercase text-neutral-400 mb-2.5">Demo logins · password Harmonica@123</div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO.map(([label, em]) => (
                  <button key={em} disabled={busy} onClick={() => submit(null, { email: em, password: 'Harmonica@123' })} className="btn-outline btn-sm justify-start">{label}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
