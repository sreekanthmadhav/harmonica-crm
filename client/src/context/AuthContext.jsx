import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null); // { user, role, permissions }
  const [meta, setMeta] = useState(null);
  const [ready, setReady] = useState(false);

  const loadSession = useCallback(async () => {
    if (!tokenStore.get()) {
      setReady(true);
      return;
    }
    try {
      const [me, m] = await Promise.all([api.get('/auth/me'), api.get('/meta')]);
      setSession(me);
      setMeta(m);
    } catch {
      tokenStore.clear();
      setSession(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadSession();
    const onLogout = () => setSession(null);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, [loadSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    tokenStore.set(res.token);
    const m = await api.get('/meta');
    setMeta(m);
    setSession({ user: res.user, role: res.role, permissions: res.permissions });
    return res;
  };

  const logout = () => {
    tokenStore.clear();
    setSession(null);
  };

  const value = useMemo(() => {
    const can = (resource, action = 'read') => Boolean(session?.permissions?.[resource]?.includes(action));
    return { session, user: session?.user, meta, ready, login, logout, can, refresh: loadSession };
  }, [session, meta, ready, loadSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
