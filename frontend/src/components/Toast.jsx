import { createContext, useContext, useMemo, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((items) => items.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((toast) => {
    const id = crypto.randomUUID();
    setToasts((items) => [...items, { id, ...toast }]);
    setTimeout(() => remove(id), toast.duration || 3000);
  }, [remove]);

  const contextValue = useMemo(
    () => ({
      success: (message) => pushToast({ type: 'success', message }),
      error: (message) => pushToast({ type: 'error', message }),
      info: (message) => pushToast({ type: 'info', message })
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[9999] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-white/10 bg-slate-900/95 p-4 text-sm text-white shadow-lg shadow-emerald-500/10"
            >
              {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />}
              {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-rose-400" aria-hidden="true" />}
              {toast.type === 'info' && <Info className="h-5 w-5 text-sky-400" aria-hidden="true" />}
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

const Toast = () => null;

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe utilizarse dentro de ToastProvider');
  return ctx;
};

export default Toast;
