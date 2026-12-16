import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { SuccessfulProject } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const SuccessfulProjectsPage: React.FC = () => {
  const { language, t } = useApp();
  const [items, setItems] = useState<SuccessfulProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<SuccessfulProject[]>('/public/successful-projects')
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          Approved Public Case Studies • Mirzaobod District
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navSuccessful}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Operating businesses and completed projects in Mirzaobod District approved for public disclosure.
        </p>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading operating projects...</div>
      ) : items.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.navSuccessful} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((proj) => (
            <div key={proj.id} className="glass-panel rounded-2xl p-6 shadow-glass">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 uppercase">
                  {proj.status_label} • {proj.sector}
                </span>
                <VerificationBadge status={proj.verification_status} />
              </div>
              <h2 className="mt-3 text-lg font-bold text-forest-950">
                {pickLocalized(proj as unknown as Record<string, unknown>, 'title', language)}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {pickLocalized(proj as unknown as Record<string, unknown>, 'summary', language)}
              </p>
              <p className="mt-3 text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                Source: {proj.source_reference || 'Public Disclosure Approved'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
