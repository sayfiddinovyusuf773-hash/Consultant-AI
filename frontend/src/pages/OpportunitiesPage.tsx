import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileText, GitCompare, Search, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { InvestmentOpportunity } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const OpportunitiesPage: React.FC = () => {
  const { language, qrSource, t } = useApp();
  const [items, setItems] = useState<InvestmentOpportunity[]>([]);
  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<InvestmentOpportunity | null>(null);
  const [loading, setLoading] = useState(true);

  const inspectOpportunity = (opp: InvestmentOpportunity) => {
    setSelectedOpp(opp);
    const sessionToken = sessionStorage.getItem('mirzaobod_session_token') || undefined;
    apiRequest(`/public/opportunities/${opp.id}/view`, {
      method: 'POST',
      body: JSON.stringify({
        language,
        qr_source_slug: qrSource,
        session_token: sessionToken,
      }),
    }).catch(() => undefined);
  };

  useEffect(() => {
    setLoading(true);
    apiRequest<InvestmentOpportunity[]>('/public/opportunities')
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const sectors = useMemo(() => Array.from(new Set(items.map((i) => i.sector))), [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (sectorFilter && item.sector !== sectorFilter) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        const blob = `${item.title_uz} ${item.title_ru} ${item.title_en} ${item.title_zh} ${item.sector} ${item.description_en}`.toLowerCase();
        if (!blob.includes(s)) return false;
      }
      return true;
    });
  }, [items, sectorFilter, search]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const comparedItems = items.filter((i) => compareIds.includes(i.id));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <Sparkles className="h-4 w-4" />
            Mirzaobod District Approved Catalog
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navOpportunities}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Only admin-approved investment opportunities for Mirzaobod District are published here.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">{t.allFilter}</option>
            {sectors.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {comparedItems.length > 0 && (
        <div className="glass-panel rounded-2xl p-6 shadow-glass border-emerald-300">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 font-bold text-forest-950">
              <GitCompare className="h-5 w-5 text-emerald-600" />
              Side-by-Side Comparison ({comparedItems.length}/3)
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Clear comparison
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Sector</th>
                  <th className="py-2 pr-4">Est. Investment</th>
                  <th className="py-2 pr-4">Land / Building</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {comparedItems.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-bold text-forest-900">
                      {pickLocalized(c as unknown as Record<string, unknown>, 'title', language)}
                    </td>
                    <td className="py-2.5 pr-4">{c.sector}</td>
                    <td className="py-2.5 pr-4">
                      {c.estimated_investment_usd
                        ? `$${c.estimated_investment_usd.toLocaleString()}`
                        : 'Pending'}
                    </td>
                    <td className="py-2.5 pr-4">{c.land_or_building_ref || 'Not assigned'}</td>
                    <td className="py-2.5">
                      <VerificationBadge status={c.verification_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500">Loading approved Mirzaobod opportunities...</div>
      ) : filtered.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.navOpportunities} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((opp) => (
            <div
              key={opp.id}
              className="glass-panel rounded-2xl p-6 shadow-glass flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-azure-50 px-2.5 py-1 text-xs font-bold text-azure-700">
                    {opp.sector}
                  </span>
                  <VerificationBadge status={opp.verification_status} />
                </div>
                <h2 className="mt-3 text-lg font-bold text-forest-950">
                  {pickLocalized(opp as unknown as Record<string, unknown>, 'title', language)}
                </h2>
                <p className="mt-2 text-sm text-slate-600 line-clamp-3">
                  {pickLocalized(opp as unknown as Record<string, unknown>, 'description', language)}
                </p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div>
                    <span className="font-semibold text-slate-800">Estimated CapEx:</span>{' '}
                    {opp.estimated_investment_usd
                      ? `$${opp.estimated_investment_usd.toLocaleString()} ${opp.currency}`
                      : 'Pending feasibility'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Site / Parcel:</span>{' '}
                    {opp.land_or_building_ref || 'Pending allocation'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Source:</span>{' '}
                    {opp.source_reference || 'Mirzaobod District Registry'}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => inspectOpportunity(opp)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {t.detailsBtn}
                </button>
                <Link
                  to={`/passport?opportunityId=${opp.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 dark:bg-emerald-500 dark:text-forest-950 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 transition"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {t.navPassport}
                </Link>
                <button
                  type="button"
                  onClick={() => toggleCompare(opp.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                    compareIds.includes(opp.id)
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-navy-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/15 hover:bg-emerald-50'
                  }`}
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  {compareIds.includes(opp.id) ? t.selectedBtn : t.compareBtn}
                </button>
                <Link
                  to={`/contact?entityType=opportunity&entityId=${opp.id}&sector=${encodeURIComponent(opp.sector)}`}
                  className="inline-flex items-center rounded-xl border border-emerald-200 dark:border-emerald-400/30 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-white/5 transition"
                >
                  {t.inquireBtn}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-w-2xl w-full rounded-3xl bg-white p-6 shadow-premium space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-lg bg-azure-50 px-2.5 py-1 text-xs font-bold text-azure-700">
                  {selectedOpp.sector}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-forest-950">
                  {pickLocalized(selectedOpp as unknown as Record<string, unknown>, 'title', language)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {pickLocalized(selectedOpp as unknown as Record<string, unknown>, 'description', language)}
            </p>
            <div className="grid sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-xs">
              <div><strong>Est. Investment:</strong> {selectedOpp.estimated_investment_usd ? `$${selectedOpp.estimated_investment_usd.toLocaleString()} ${selectedOpp.currency}` : 'Pending'}</div>
              <div><strong>Site / Parcel:</strong> {selectedOpp.land_or_building_ref || 'Pending'}</div>
              <div><strong>Raw Materials:</strong> {selectedOpp.raw_materials_info || 'Pending verification'}</div>
              <div><strong>Infrastructure:</strong> {selectedOpp.infrastructure_info || 'Pending verification'}</div>
              <div><strong>Incentives:</strong> {selectedOpp.financing_incentives_info || 'See Incentives module'}</div>
              <div><strong>Source:</strong> {selectedOpp.source_reference || 'Mirzaobod Registry'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
