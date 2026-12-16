import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const EmptyVerifiedState: React.FC<{ moduleLabel?: string }> = ({ moduleLabel }) => {
  const { t } = useApp();
  return (
    <div className="glass-panel rounded-2xl p-8 md:p-10 text-center max-w-2xl mx-auto shadow-glass">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-700 dark:text-emerald-300">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h3 className="text-xl font-bold text-forest-900 dark:text-white">
        {moduleLabel ? `${moduleLabel}: ` : ''}
        {t.emptyStateTitle}
      </h3>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t.emptyStateDesc}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 rounded-xl bg-forest-800 dark:bg-emerald-500 dark:text-forest-950 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition"
        >
          {t.contactResponsibleBtn}
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/ai-consultant"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-white dark:bg-navy-900 px-5 py-2.5 text-sm font-semibold text-forest-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-navy-800 transition"
        >
          {t.navAI}
        </Link>
      </div>
    </div>
  );
};
