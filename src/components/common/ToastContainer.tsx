import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast, locale } = useApp();
  if (!toasts.length) return null;

  return (
    <div
      className={`fixed bottom-5 ${locale === 'ar' ? 'left-5' : 'right-5'} z-[70] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0`}
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone =
          toast.type === 'success'
            ? 'border-emerald-500/30 bg-white dark:bg-[#131620] text-emerald-700 dark:text-emerald-300'
            : toast.type === 'error'
              ? 'border-rose-500/30 bg-white dark:bg-[#131620] text-rose-700 dark:text-rose-300'
              : 'border-violet-500/30 bg-white dark:bg-[#131620] text-slate-800 dark:text-slate-100';
        const Icon =
          toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;

        return (
          <div
            key={toast.id}
            className={`animate-toast pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg ${tone}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss"
              className="opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
