import { CheckCircle2, Info, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useSchool();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-[#1C1917] text-[#FBF9F5] border border-white/10 rounded-lg px-4 py-3 shadow-lg flex items-start gap-3 transition-all duration-200"
        >
          {toast.tone === 'default' ? (
            <Info className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Tutup notifikasi"
            className="text-stone-400 hover:text-white transition-colors p-0.5 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
