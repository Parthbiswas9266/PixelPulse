import React from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export function Toast({ toast }) {
  if (!toast) return null;

  const variant = toast.type || 'info';
  const Icon =
    variant === 'warning'
      ? AlertTriangle
      : variant === 'success'
        ? CheckCircle2
        : Info;

  const styles =
    variant === 'warning'
      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-[#1e1b16] dark:text-amber-300'
      : variant === 'success'
        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-[#0f1f1c] dark:text-emerald-300'
        : 'border-sky-200 bg-[#fbfaf7] text-slate-900 dark:border-sky-500/40 dark:bg-[#111827] dark:text-white';

  return (
    <div
      className={`pp-toast-enter fixed bottom-5 right-5 z-50 max-w-sm flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl shadow-slate-900/10 dark:shadow-black/50 text-sm font-medium ${styles}`}
      role="status"
      aria-live="polite"
    >
      <Icon className="w-4 h-4 shrink-0 text-sky-500 dark:text-sky-400" />
      <span>{toast.message}</span>
    </div>
  );
}
