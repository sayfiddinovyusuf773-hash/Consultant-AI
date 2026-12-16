import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Building2,
  Download,
  FileText,
  Landmark,
  Layers,
  MapPin,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { SectorDetailResponse } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { Tilt3DCard } from '../components/three/Tilt3DCard';

export const SectorDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useApp();
  const [detail, setDetail] = useState<SectorDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiRequest<SectorDetailResponse>(`/public/sectors/${slug}`)
      .then(setDetail)
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-500 dark:text-slate-400">
        {t.loadingText}
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <p className="text-lg font-bold">{t.notEntered}</p>
        <Link to="/sectors" className="inline-flex items-center gap-2 text-sm font-bold text-emerald-600">
          <ArrowLeft className="h-4 w-4" /> {t.backToSectors}
        </Link>
      </div>
    );
  }

  const { sector, opportunities, successful_projects, land_plots, vacant_buildings, resources, incentives } = detail;
  const sectorName = pickLocalized(sector as unknown as Record<string, unknown>, 'name', language);
  const sectorOverview = pickLocalized(sector as unknown as Record<string, unknown>, 'overview', language);
  const sectorInfra = pickLocalized(sector as unknown as Record<string, unknown>, 'infrastructure', language);
  const sectorRaw = pickLocalized(sector as unknown as Record<string, unknown>, 'raw_materials', language);

  const stats = sector.statistics_json || [];
  const chartData = sector.chart_data_json || [];
  const docs = sector.documents_json || [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/sectors"
        className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.backToSectors}
      </Link>

      {/* Invest.gov.uz-inspired Sector Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-[#04140f] via-[#072219] to-[#0b1f3a] text-white p-8 shadow-premium border border-emerald-400/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-300">
            #{sector.display_order} • {t.brandTag}
          </span>
          <div className="flex items-center gap-3">
            <VerificationBadge status={sector.verification_status} />
            <span className="text-xs text-slate-300">
              {t.lastUpdated}: {new Date(sector.updated_at).toLocaleDateString()}
            </span>
          </div>
        </div>

        <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold">{sectorName}</h1>
        <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
          {sectorOverview}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={`/ai-consultant?sector=${encodeURIComponent(sectorName)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-forest-950 hover:bg-emerald-400 transition"
          >
            <Bot className="h-4 w-4" />
            {t.ctaConsultAI}
          </Link>
          <Link
            to={`/contact?sector=${encodeURIComponent(sectorName)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-azure-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-azure-500 transition"
          >
            <MessageSquarePlus className="h-4 w-4" />
            {t.ctaSubmitInquiry}
          </Link>
        </div>
      </div>

      {/* Verified Statistics + Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-forest-950 dark:text-white">
            <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            {t.sectorStats}
          </div>
          {stats.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.notEntered}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {stats.map((st, idx) => (
                <Tilt3DCard key={idx} className="rounded-2xl border border-slate-200 dark:border-emerald-400/20 bg-white/80 dark:bg-navy-900/70 p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {pickLocalized(st as unknown as Record<string, unknown>, 'label', language)}
                  </div>
                  <div className="mt-1 text-xl font-extrabold text-forest-950 dark:text-emerald-300">
                    {st.value} {st.unit || ''}
                  </div>
                </Tilt3DCard>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-forest-950 dark:text-white">
            <TrendingUp className="h-5 w-5 text-azure-600 dark:text-azure-400" />
            {t.sectorCharts}
          </div>
          {chartData.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.notEntered}
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Infrastructure & Raw Materials */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="glass-panel rounded-3xl p-6 space-y-2">
          <h2 className="text-base font-bold flex items-center gap-2 text-forest-950 dark:text-white">
            <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            {t.sectorResources}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {sectorRaw || (resources.length > 0 ? `${resources.length} verified records` : t.notEntered)}
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-2">
          <h2 className="text-base font-bold flex items-center gap-2 text-forest-950 dark:text-white">
            <Building2 className="h-4 w-4 text-azure-600 dark:text-azure-400" />
            {t.sectorInfrastructure}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {sectorInfra || t.notEntered}
          </p>
        </div>
      </div>

      {/* Investment Opportunities & Passports */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2 text-forest-950 dark:text-white">
            <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            {t.sectorOpportunities} & {t.sectorPassports}
          </h2>
        </div>
        {opportunities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.notEntered}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {opportunities.map((opp) => (
              <div key={opp.id} className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-navy-900/70 p-4 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-azure-700 dark:text-azure-300">{opp.sector}</span>
                  <VerificationBadge status={opp.verification_status} />
                </div>
                <div className="font-bold text-sm text-forest-950 dark:text-white">
                  {pickLocalized(opp as unknown as Record<string, unknown>, 'title', language)}
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  {opp.estimated_investment_usd ? `$${opp.estimated_investment_usd.toLocaleString()} ${opp.currency}` : t.notEntered}
                </div>
                <div className="pt-2 flex gap-2">
                  <Link to={`/passport?opportunityId=${opp.id}`} className="inline-flex items-center gap-1 rounded-lg bg-forest-900 dark:bg-emerald-500 dark:text-forest-950 px-3 py-1.5 font-bold text-white">
                    <FileText className="h-3.5 w-3.5" /> PDF
                  </Link>
                  <Link to={`/contact?entityType=opportunity&entityId=${opp.id}&sector=${encodeURIComponent(opp.sector)}`} className="inline-flex items-center rounded-lg border border-emerald-400/40 px-3 py-1.5 font-bold">
                    {t.inquireBtn}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Land & Buildings, Incentives, Successful Projects, Documents */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h3 className="font-bold flex items-center gap-2 text-forest-950 dark:text-white">
            <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            {t.sectorLandBuildings}
          </h3>
          {land_plots.length === 0 && vacant_buildings.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.notEntered}</p>
          ) : (
            <div className="space-y-2 text-xs">
              {land_plots.slice(0, 4).map((l) => (
                <div key={l.id} className="rounded-xl bg-white/70 dark:bg-navy-900/60 p-3 border border-slate-200 dark:border-white/10">
                  <strong>[{l.code}]</strong> {pickLocalized(l as unknown as Record<string, unknown>, 'title', language)} — {l.location_mahalla}
                </div>
              ))}
              {vacant_buildings.slice(0, 4).map((b) => (
                <div key={b.id} className="rounded-xl bg-white/70 dark:bg-navy-900/60 p-3 border border-slate-200 dark:border-white/10">
                  <strong>[{b.code}]</strong> {pickLocalized(b as unknown as Record<string, unknown>, 'title', language)} — {b.location_mahalla}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h3 className="font-bold flex items-center gap-2 text-forest-950 dark:text-white">
            <Landmark className="h-4 w-4 text-azure-600 dark:text-azure-400" />
            {t.sectorIncentives}
          </h3>
          {incentives.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.notEntered}</p>
          ) : (
            <div className="space-y-2 text-xs">
              {incentives.slice(0, 5).map((inc) => (
                <div key={inc.id} className="rounded-xl bg-white/70 dark:bg-navy-900/60 p-3 border border-slate-200 dark:border-white/10">
                  <div className="font-bold">{pickLocalized(inc as unknown as Record<string, unknown>, 'title', language)}</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">{inc.terms_summary}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h3 className="font-bold flex items-center gap-2 text-forest-950 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            {t.sectorSuccessful}
          </h3>
          {successful_projects.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.notEntered}</p>
          ) : (
            <div className="space-y-2 text-xs">
              {successful_projects.map((sp) => (
                <div key={sp.id} className="rounded-xl bg-white/70 dark:bg-navy-900/60 p-3 border border-slate-200 dark:border-white/10">
                  <div className="font-bold">{pickLocalized(sp as unknown as Record<string, unknown>, 'title', language)}</div>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                    {pickLocalized(sp as unknown as Record<string, unknown>, 'summary', language)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h3 className="font-bold flex items-center gap-2 text-forest-950 dark:text-white">
            <FileText className="h-4 w-4 text-azure-600 dark:text-azure-400" />
            {t.sectorDocuments}
          </h3>
          {docs.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.notEntered}</p>
          ) : (
            <div className="space-y-2 text-xs">
              {docs.map((d) => (
                <a
                  key={d.stored_name}
                  href={`/api/public/sectors/${sector.slug}/documents/${d.stored_name}`}
                  className="flex items-center justify-between rounded-xl bg-white/70 dark:bg-navy-900/60 p-3 border border-slate-200 dark:border-white/10 hover:border-emerald-400"
                >
                  <span className="font-semibold truncate">{d.title}</span>
                  <Download className="h-4 w-4 text-emerald-600 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
