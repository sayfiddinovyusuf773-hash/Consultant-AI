import React, { useEffect, useState } from 'react';
import { Download, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import { DistrictIndicator, DistrictResource, EconomicTimeSeries, TerritoryProfile } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';

interface DemographyResp {
  indicators: DistrictIndicator[];
  population_series: EconomicTimeSeries[];
  structure_series: EconomicTimeSeries[];
}

const SLICE_COLORS = ['#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#6366f1'];

export const DemographyPage: React.FC = () => {
  const { language, t } = useApp();
  const [demo, setDemo] = useState<DemographyResp | null>(null);
  const [workforce, setWorkforce] = useState<DistrictResource[]>([]);
  const [mahallas, setMahallas] = useState<TerritoryProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiRequest<DemographyResp>('/public/demography'),
      apiRequest<DistrictResource[]>('/public/resources?category=workforce'),
      apiRequest<{ profiles: TerritoryProfile[] }>('/public/territory-profiles?territory_type=mahalla'),
    ])
      .then(([dRes, wRes, mRes]) => {
        setDemo(dRes);
        setWorkforce(wRes || []);
        setMahallas(mRes.profiles || []);
      })
      .catch(() => {
        setDemo(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const popSeries = demo?.population_series || [];
  const structSeries = demo?.structure_series || [];

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-[#060d1f] via-[#072219] to-[#0b1f3a] text-white p-7 sm:p-8 shadow-premium border border-cyan-400/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Users className="h-4 w-4" />
            {t.brandTag}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold">{t.demoTitle}</h1>
          <p className="mt-1 text-sm text-slate-300">{t.demoSub}</p>
        </div>

        <button
          type="button"
          onClick={() => window.open(`/api/public/charts/export-pdf?domain=demography_population&language=${language}`, '_blank')}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition self-start md:self-auto"
        >
          <Download className="h-4 w-4" />
          {t.exportPDF}
        </button>
      </div>

      {/* Verified District Indicators */}
      {demo && demo.indicators.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {demo.indicators.map((ind) => (
            <div key={ind.id} className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {pickLocalized(ind as unknown as Record<string, unknown>, 'label', language)}
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-950 dark:text-cyan-300">
                  {ind.verification_status === 'pending_verification' ? t.notEntered : `${ind.value_text} ${ind.unit || ''}`}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">{ind.data_source}</div>
              </div>
              <VerificationBadge status={ind.verification_status} />
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500">{t.loadingText}</div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Population Trend */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="text-base font-extrabold">{t.demoPopTrend}</h2>
              {popSeries.length === 0 ? (
                <div className="h-56 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 flex items-center justify-center text-xs text-slate-500">
                  {t.notEntered}
                </div>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={popSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                      <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} dot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Age & Structure */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="text-base font-extrabold">{t.demoStructure}</h2>
              {structSeries.length === 0 ? (
                <div className="h-56 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 flex items-center justify-center text-xs text-slate-500">
                  {t.notEntered}
                </div>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={structSeries.map((s) => ({
                          name: pickLocalized(s as unknown as Record<string, unknown>, 'title', language),
                          value: s.value,
                        }))}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {structSeries.map((s, idx) => (
                          <Cell key={s.id} fill={SLICE_COLORS[idx % SLICE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Workforce & Mahallas */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-6 space-y-3">
              <h2 className="text-base font-extrabold">{t.demoWorkforce}</h2>
              {workforce.length === 0 ? (
                <p className="text-xs text-slate-500">{t.notEntered}</p>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {workforce.map((w) => (
                    <div key={w.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 flex justify-between items-center">
                      <div>
                        <div className="font-bold">{pickLocalized(w as unknown as Record<string, unknown>, 'title', language)}</div>
                        <div className="text-slate-500">{w.source_reference}</div>
                      </div>
                      <span className="font-extrabold text-emerald-700 dark:text-emerald-300">
                        {w.annual_volume_or_count || t.notEntered} {w.unit || ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-3xl p-6 space-y-3">
              <h2 className="text-base font-extrabold">{t.demoMahallas}</h2>
              {mahallas.length === 0 ? (
                <p className="text-xs text-slate-500">{t.notEntered}</p>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={mahallas.map((m) => ({
                        name: pickLocalized(m as unknown as Record<string, unknown>, 'name', language),
                        population: m.population_count || 0,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="population" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
