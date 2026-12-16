import React, { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { DistrictResource } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const ResourcesPage: React.FC = () => {
  const { language, t } = useApp();
  const [items, setItems] = useState<DistrictResource[]>([]);
  const [cat, setCat] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<DistrictResource[]>('/public/resources')
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = cat ? items.filter((i) => i.category === cat) : items;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <Layers className="h-4 w-4" />
            Mirzaobod Raw Materials, Agriculture & Workforce
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navResources}</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: '', label: 'All' },
            { id: 'agriculture', label: 'Agriculture' },
            { id: 'raw_material', label: 'Raw Materials' },
            { id: 'workforce', label: 'Workforce' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCat(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                cat === tab.id
                  ? 'bg-forest-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading verified resources...</div>
      ) : filtered.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.navResources} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((res) => (
            <div key={res.id} className="glass-panel rounded-2xl p-6 shadow-glass">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 uppercase">
                  {res.category.replace('_', ' ')}
                </span>
                <VerificationBadge status={res.verification_status} />
              </div>
              <h2 className="mt-3 text-lg font-bold text-forest-950">
                {pickLocalized(res as unknown as Record<string, unknown>, 'title', language)}
              </h2>
              <div className="mt-3 text-2xl font-extrabold text-emerald-700">
                {res.annual_volume_or_count || 'Pending figure'}{' '}
                <span className="text-sm font-medium text-slate-500">{res.unit || ''}</span>
              </div>
              {res.seasonality_or_notes && (
                <p className="mt-2 text-xs text-slate-600">{res.seasonality_or_notes}</p>
              )}
              <p className="mt-3 text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                {res.aggregation_note} • {res.source_reference || 'Mirzaobod District Registry'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
