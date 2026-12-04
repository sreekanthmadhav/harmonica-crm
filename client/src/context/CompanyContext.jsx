import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, companyStore } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CompanyContext = createContext(null);
const WON = { key: 'won', label: 'Won', probability: 100 };
const LOST = { key: 'lost', label: 'Lost', probability: 0 };

/** Stage list (open stages + won/lost) for a company, or the default pipeline. */
export function stagesFor(company, meta) {
  if (company?.pipeline?.length) return [...company.pipeline, WON, LOST];
  return meta?.dealStages || [];
}

export function CompanyProvider({ children }) {
  const { session, meta } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [current, setCurrentState] = useState(companyStore.get());
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    const res = await api.get('/companies');
    setCompanies(res.data);
    const saved = companyStore.get();
    const valid = saved === 'all' ? res.data.length !== 1 : res.data.some((c) => c._id === saved);
    // A user who works for one company always lands in it.
    const next = valid ? saved : res.data.length === 1 ? res.data[0]._id : 'all';
    companyStore.set(next);
    setCurrentState(next);
    setLoaded(true);
  }, [session]);

  useEffect(() => {
    setLoaded(false);
    load().catch(() => setLoaded(true));
  }, [load]);

  const setCurrent = (id) => {
    companyStore.set(id);
    setCurrentState(id);
  };

  const value = useMemo(() => {
    const company = companies.find((c) => c._id === current) || null;
    return {
      companies,
      current,
      company,
      isAll: !company,
      canSeeAll: companies.length > 1,
      setCurrent,
      reload: load,
      loaded,
      stages: stagesFor(company, meta),
      useCases: company?.useCases?.length ? company.useCases : meta?.useCases || [],
      byId: (id) => companies.find((c) => c._id === (id?._id || id)),
      // Personas of the selected company (or every company in "all" view).
      personas: (company ? [company] : companies).flatMap((c) => (c.profile?.personas || []).map((p) => ({ ...p, firm: c._id, firmName: c.shortName || c.name }))),
      personaName: (firm, key) => {
        if (!key) return '';
        const co = companies.find((c) => c._id === (firm?._id || firm));
        const list = co ? co.profile?.personas || [] : companies.flatMap((c) => c.profile?.personas || []);
        return list.find((p) => p.key === key)?.name || key;
      },
    };
  }, [companies, current, meta, loaded, load]);

  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
}

export const useCompany = () => useContext(CompanyContext);
