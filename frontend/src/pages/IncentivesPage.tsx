import React, { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { IncentiveProgram } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const IncentivesPage: React.FC = () => {
  const { language, t } = useApp();
  const [items, setItems] = useState<IncentiveProgram[]>([]);
  const [cat, setCat] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<IncentiveProgram[]>('/public/incentives')
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = cat ? items.filter((i) => i.category === cat) : items;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-azure-700">
            <Landmark className="h-4 w-4" />
            Verified Tax Benefits, Bank Credit & State Programs
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navIncentives}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Only legally referenced and admin-verified incentives applicable in Mirzaobod District are listed.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: '', label: 'All' },
            { id: 'tax_benefit', label: 'Tax Benefits' },
            { id: 'bank_financing', label: 'Bank Financing' },
            { id: 'government_program', label: 'Government Programs' },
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
        <div className="text-sm text-slate-500">Loading verified incentives...</div>
      ) : filtered.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.navIncentives} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((inc) => (
            <div key={inc.id} className="glass-panel rounded-2xl p-6 shadow-glass">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-azure-50 px-2.5 py-1 text-xs font-bold text-azure-700 uppercase">
                  {inc.category.replace('_', ' ')}
                </span>
                <VerificationBadge status={inc.verification_status} />
              </div>
              <h2 className="mt-3 text-lg font-bold text-forest-950">
                {pickLocalized(inc as unknown as Record<string, unknown>, 'title', language)}
              </h2>
              <div className="mt-3 space-y-2 text-xs text-slate-700">
                <p><strong>Terms:</strong> {inc.terms_summary}</p>
                <p><strong>Eligibility:</strong> {inc.eligibility_summary}</p>
                {inc.issuing_authority && <p><strong>Authority:</strong> {inc.issuing_authority}</p>}
                {inc.legal_reference && <p><strong>Legal Basis:</strong> {inc.legal_reference}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
