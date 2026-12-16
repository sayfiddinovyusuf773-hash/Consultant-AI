import React, { useEffect, useState } from 'react';
import { ShieldCheck, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { LocalDemandRecord } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const LocalDemandPage: React.FC = () => {
  const { language, t } = useApp();
  const [items, setItems] = useState<LocalDemandRecord[]>([]);
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<LocalDemandRecord[]>('/public/local-demand')
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filterType ? items.filter((i) => i.demand_type === filterType) : items;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <TrendingUp className="h-4 w-4" />
            Aggregated Import Substitution & Public Procurement
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navLocalDemand}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: '', label: 'All Demand' },
            { id: 'import_substitution', label: 'Aggregated Imports' },
            { id: 'government_procurement', label: 'Gov Procurement' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filterType === tab.id
                  ? 'bg-forest-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-xs text-emerald-900">
        <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
        <span>
          <strong>Data Privacy Guarantee:</strong> Tax and customs figures are strictly aggregated at the Mirzaobod District level. Individual company records are never exposed.
        </span>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading aggregated demand records...</div>
      ) : filtered.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.navLocalDemand} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rec) => (
            <div key={rec.id} className="glass-panel rounded-2xl p-6 shadow-glass">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 uppercase">
                  {rec.demand_type.replace('_', ' ')}
                </span>
                <VerificationBadge status={rec.verification_status} />
              </div>
              <h2 className="mt-3 text-lg font-bold text-forest-950">
                {pickLocalized(rec as unknown as Record<string, unknown>, 'title', language)}
              </h2>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <div><strong>Category / HS:</strong> {rec.hs_or_category || 'District category'}</div>
                <div><strong>Aggregated Volume/Value:</strong> {rec.aggregated_volume_or_value || 'Pending figure'}</div>
                <div><strong>Scope:</strong> {rec.aggregation_level}</div>
                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                  {rec.privacy_compliance_note}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
