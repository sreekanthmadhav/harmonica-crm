import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  // push(message, type, { action: { label, onClick } }): an action (such as Undo) keeps the toast up longer.
  const push = useCallback((message, type = 'success', opts = {}) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type, action: opts.action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), opts.action ? 10000 : 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="animate-fade-in flex items-center gap-2.5 rounded-lg bg-ink text-white pl-3 pr-2 py-2.5 shadow-pop min-w-[260px] max-w-sm">
            {t.type === 'error' ? <AlertTriangle size={16} className="text-brand-500 shrink-0" /> : <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />}
            <span className="text-sm flex-1">{t.message}</span>
            {t.action && <button onClick={() => { setToasts((x) => x.filter((y) => y.id !== t.id)); t.action.onClick(); }} className="text-sm font-semibold text-blue-300 hover:text-white px-1.5">{t.action.label}</button>}
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="p-1 text-neutral-400 hover:text-white"><X size={14} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
