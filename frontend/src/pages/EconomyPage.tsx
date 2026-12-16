import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Filter, GitCompare, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { EconomicTimeSeries } from '../types';
import { pickLocalized } from '../i18n/translations';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

interface EconomyDashboardData {
  pillars: Array<{
    key: string;
    color: string;
    name_uz: string;
    name_en: string;
    name_ru: string;
    has_verified_data: boolean;
    chart_weight?: number | null;
  }>;
}

export const EconomyPage: React.FC = () => {
  const { language, t } = useApp();
  const [series, setSeries] = useState<EconomicTimeSeries[]>([]);
  const [pillars, setPillars] = useState<EconomyDashboardData['pillars']>([]);
  const [yearRange, setYearRange] = useState<'2021_2026' | 'all'>('all');
  const [domainFilter, setDomainFilter] = useState<string>('');
  const [compareMode, setCompareMode] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<EconomicTimeSeries | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (yearRange === '2021_2026') {
      params.set('start_year', '2021');
      params.set('end_year', '2026');
    }
    if (domainFilter) params.set('domain', domainFilter);

    Promise.all([
      apiRequest<{ series: EconomicTimeSeries[] }>(`/public/economy-series?${params.toString()}`),
      apiRequest<EconomyDashboardData>('/public/economy-dashboard'),
    ])
      .then(([sRes, dRes]) => {
        setSeries(sRes.series || []);
        setPillars(dRes.pillars || []);
      })
      .catch(() => {
        setSeries([]);
        setPillars([]);
      })
      .finally(() => setLoading(false));
  }, [yearRange, domainFilter]);

  const byDomain = useMemo(() => {
    const map: Record<string, EconomicTimeSeries[]> = {
      economy_gdp: [],
      investment_dynamics: [],
      export_import: [],
      industrial_output: [],
    };
    series.forEach((s) => {
      if (map[s.domain]) map[s.domain].push(s);
    });
    return map;
  }, [series]);

  const sectorPieData = useMemo(() => {
    const valid = pillars.filter((p) => p.chart_weight && p.chart_weight > 0);
    return valid.map((p) => ({
      name: pickLocalized(p as unknown as Record<string, unknown>, 'name', language),
      value: p.chart_weight || 0,
      color: p.color,
    }));
  }, [pillars, language]);

  const handleDownloadPdf = () => {
    const p = new URLSearchParams({ language });
    if (domainFilter) p.set('domain', domainFilter);
    if (yearRange === '2021_2026') {
      p.set('start_year', '2021');
      p.set('end_year', '2026');
    }
    window.open(`/api/public/charts/export-pdf?${p.toString()}`, '_blank');
  };

  const renderChartCard = (
    title: string,
    items: EconomicTimeSeries[],
    chartType: 'line' | 'area' | 'trade' | 'bar'
  ) => (
    <div className="glass-panel rounded-3xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold text-slate-950 dark:text-white">{title}</h2>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {items.length ? `${items[0].unit}` : ''}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="h-56 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          {t.notEntered}
        </div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'line' ? (
              <LineChart data={items} onClick={(e) => e?.activePayload?.[0]?.payload && setSelectedPoint(e.activePayload[0].payload)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 5 }} activeDot={{ r: 7 }} />
              </LineChart>
            ) : chartType === 'area' ? (
              <AreaChart data={items} onClick={(e) => e?.activePayload?.[0]?.payload && setSelectedPoint(e.activePayload[0].payload)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.22} strokeWidth={2.5} />
              </AreaChart>
            ) : chartType === 'trade' ? (
              <BarChart data={items} onClick={(e) => e?.activePayload?.[0]?.payload && setSelectedPoint(e.activePayload[0].payload)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" name="Export / Primary" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="secondary_value" name="Import / Secondary" fill="#ec4899" radius={[6, 6, 0, 0]} />
              </BarChart>
            ) : (
              <BarChart data={items} onClick={(e) => e?.activePayload?.[0]?.payload && setSelectedPoint(e.activePayload[0].payload)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-gradient-to-br from-[#060d1f] via-[#072219] to-[#0b1f3a] text-white p-7 sm:p-8 shadow-premium border border-cyan-400/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <TrendingUp className="h-4 w-4" />
            {t.brandTag}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold">{t.econTitle}</h1>
          <p className="mt-1 text-sm text-slate-300">{t.econSub}</p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition self-start lg:self-auto"
        >
          <Download className="h-4 w-4" />
          {t.exportPDF}
        </button>
      </motion.div>

      {/* Filters Bar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-emerald-600 dark:text-cyan-400" />
          <button
            type="button"
            onClick={() => setYearRange('2021_2026')}
            className={`rounded-xl px-3.5 py-2 font-bold transition ${
              yearRange === '2021_2026'
                ? 'bg-slate-900 text-white dark:bg-cyan-400 dark:text-slate-950'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/15'
            }`}
          >
            {t.filter2021_2026}
          </button>
          <button
            type="button"
            onClick={() => setYearRange('all')}
            className={`rounded-xl px-3.5 py-2 font-bold transition ${
              yearRange === 'all'
                ? 'bg-slate-900 text-white dark:bg-cyan-400 dark:text-slate-950'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/15'
            }`}
          >
            {t.filterAllYears}
          </button>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 font-semibold"
          >
            <option value="">{t.filterMetricType}: {t.allFilter}</option>
            <option value="economy_gdp">{t.econGrowthTitle}</option>
            <option value="investment_dynamics">{t.econInvestTitle}</option>
            <option value="export_import">{t.econTradeTitle}</option>
            <option value="industrial_output">{t.econIndTitle}</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setCompareMode((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold border transition ${
            compareMode
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-navy-900 border-slate-200 dark:border-white/15'
          }`}
        >
          <GitCompare className="h-4 w-4" />
          {t.compareYearsBtn}
        </button>
      </div>

      {/* Selected Point Inspection */}
      {selectedPoint && (
        <div className="glass-panel rounded-2xl p-4 border-cyan-400/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold uppercase text-cyan-700 dark:text-cyan-300">{t.selectedPointLabel}:</span>{' '}
            <strong>{pickLocalized(selectedPoint as unknown as Record<string, unknown>, 'title', language)}</strong> ({selectedPoint.year}) —{' '}
            <strong className="text-sm text-emerald-700 dark:text-emerald-300">
              {selectedPoint.value.toLocaleString()} {selectedPoint.unit}
            </strong>
            {selectedPoint.secondary_value !== null && selectedPoint.secondary_value !== undefined && (
              <span> / {selectedPoint.secondary_value.toLocaleString()} {selectedPoint.unit}</span>
            )}
          </div>
          <span className="text-slate-500 dark:text-slate-400">
            {selectedPoint.data_source} • {t.lastUpdated}: {new Date(selectedPoint.updated_at).toLocaleDateString()}
          </span>
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500">{t.loadingText}</div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {renderChartCard(t.econGrowthTitle, byDomain.economy_gdp, 'line')}
            {renderChartCard(t.econInvestTitle, byDomain.investment_dynamics, 'area')}
            {renderChartCard(t.econTradeTitle, byDomain.export_import, 'trade')}
            {renderChartCard(t.econIndTitle, byDomain.industrial_output, 'bar')}
          </div>

          {/* Sector Shares Donut */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">{t.econShareTitle}</h2>
            {sectorPieData.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                {t.notEntered}
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sectorPieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                      {sectorPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Year Comparison Table */}
          {compareMode && (
            <div className="glass-panel rounded-3xl p-6 overflow-x-auto">
              <h3 className="text-sm font-bold mb-3">{t.compareYearsBtn}</h3>
              {series.length === 0 ? (
                <EmptyVerifiedState moduleLabel={t.econTitle} />
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                      <th className="py-2 pr-3">Year</th>
                      <th className="py-2 pr-3">Domain</th>
                      <th className="py-2 pr-3">Indicator</th>
                      <th className="py-2 pr-3">Value</th>
                      <th className="py-2 pr-3">Secondary</th>
                      <th className="py-2">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {series.map((row) => (
                      <tr key={row.id} className="border-b border-slate-100 dark:border-white/5">
                        <td className="py-2 pr-3 font-bold">{row.year}</td>
                        <td className="py-2 pr-3">{row.domain}</td>
                        <td className="py-2 pr-3">{pickLocalized(row as unknown as Record<string, unknown>, 'title', language)}</td>
                        <td className="py-2 pr-3 font-bold text-emerald-700 dark:text-emerald-300">{row.value.toLocaleString()} {row.unit}</td>
                        <td className="py-2 pr-3">{row.secondary_value !== null && row.secondary_value !== undefined ? `${row.secondary_value.toLocaleString()} ${row.unit}` : '-'}</td>
                        <td className="py-2 text-slate-500">{row.data_source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
