import React from 'react';
import { CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { VerificationStatus } from '../types';
import { useApp } from '../context/AppContext';

export const VerificationBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  const { t } = useApp();
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
        {t.verifiedBadge}
      </span>
    );
  }
  if (status === 'estimated') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-400/30">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
        {t.estimatedBadge}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/15">
      <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
      {t.pendingBadge}
    </span>
  );
};
