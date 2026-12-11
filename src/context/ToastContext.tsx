import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextType {
  toast: (type: ToastType, title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((type: ToastType, title: string, message?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  }, [removeToast]);

  const success = useCallback((title: string, message?: string) => toast('success', title, message), [toast]);
  const error = useCallback((title: string, message?: string) => toast('error', title, message), [toast]);
  const warning = useCallback((title: string, message?: string) => toast('warning', title, message), [toast]);
  const info = useCallback((title: string, message?: string) => toast('info', title, message), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 max-w-md w-full pointer-events-none">
        {toasts.map(t => {
          const borderClass =
            t.type === 'success' ? 'border-[#237A57] bg-white' :
            t.type === 'error' ? 'border-[#B42318] bg-white' :
            t.type === 'warning' ? 'border-[#B7791F] bg-white' :
            'border-[#2563A6] bg-white';

          const icon =
            t.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-[#237A57] flex-shrink-0" /> :
            t.type === 'error' ? <AlertCircle className="w-5 h-5 text-[#B42318] flex-shrink-0" /> :
            t.type === 'warning' ? <AlertTriangle className="w-5 h-5 text-[#B7791F] flex-shrink-0" /> :
            <Info className="w-5 h-5 text-[#2563A6] flex-shrink-0" />;

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start p-3.5 rounded-[6px] border shadow-dropdown transition-all duration-200 ${borderClass}`}
            >
              <div className="mr-3 mt-0.5">{icon}</div>
              <div className="flex-1 mr-2">
                <p className="text-xs font-semibold text-slateText-main">{t.title}</p>
                {t.message && <p className="text-xs text-slateText-muted mt-0.5">{t.message}</p>}
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-slateText-muted hover:text-slateText-main p-0.5 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
