import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  Landmark,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { EconomicSector, PublicOverview } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { Tilt3DCard } from '../components/three/Tilt3DCard';

const MirzaobodHero3D = lazy(() =>
  import('../components/three/MirzaobodHero3D').then((m) => ({ default: m.MirzaobodHero3D }))
);

interface EconomyPillar {
  key: 'construction' | 'agriculture' | 'services' | 'industry';
  slug: string;
  color: string;
  name_uz: string;
  name_en: string;
  name_ru: string;
  overview_uz: string;
  overview_en: string;
  overview_ru: string;
  has_verified_data: boolean;
  verification_status: 'verified' | 'estimated' | 'pending_verification';
  primary_value?: string | null;
  primary_unit?: string | null;
  chart_weight?: number | null;
  opportunities_count: number;
  sub_sectors: Array<{
    slug: string;
    name_uz: string;
    name_en: string;
    name_ru: string;
  }>;
}

interface EconomyDashboardData {
  jurisdiction: string;
  center_metric: {
    has_verified_data: boolean;
    value_text?: string | null;
    unit?: string | null;
    approved_opportunities_total: number;
    approved_sectors_total: number;
  };
  pillars: EconomyPillar[];
}

export const HomePage: React.FC = () => {
  const { language, theme, t } = useApp();
  const [economy, setEconomy] = useState<EconomyDashboardData | null>(null);
  const [overview, setOverview] = useState<PublicOverview | null>(null);
  const [sectors, setSectors] = useState<EconomicSector[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('agriculture');

  useEffect(() => {
    apiRequest<EconomyDashboardData>('/public/economy-dashboard')
      .then(setEconomy)
      .catch(() => setEconomy(null));
    apiRequest<PublicOverview>('/public/overview')
      .then(setOverview)
      .catch(() => setOverview(null));
    apiRequest<EconomicSector[]>('/public/sectors')
      .then(setSectors)
      .catch(() => setSectors([]));
  }, []);

  const pillars = economy?.pillars || [];
  const hasRealChartWeights = pillars.some((p) => p.chart_weight && p.chart_weight > 0);
  const totalWeight = pillars.reduce((acc, p) => acc + (p.chart_weight || 0), 0);

  const donutData = useMemo(() => {
    return pillars.map((p) => {
      const value = hasRealChartWeights ? (p.chart_weight && p.chart_weight > 0 ? p.chart_weight : 0.1) : 25;
      const pct = hasRealChartWeights && totalWeight > 0 ? Math.round(((p.chart_weight || 0) / totalWeight) * 100) : null;
      return {
        key: p.key,
        slug: p.slug,
        name: pickLocalized(p as unknown as Record<string, unknown>, 'name', language),
        value,
        pct,
        color: p.color,
        pillar: p,
      };
    });
  }, [pillars, hasRealChartWeights, totalWeight, language]);

  const activePillar = pillars.find((p) => p.key === selectedKey) || pillars[0] || null;
  const leftPillars = pillars.filter((p) => p.key === 'construction' || p.key === 'agriculture');
  const rightPillars = pillars.filter((p) => p.key === 'services' || p.key === 'industry');

  const registryChartData = overview
    ? [
        { name: t.navOpportunities, count: overview.verified_counts.opportunities },
        { name: t.navLandMap, count: overview.verified_counts.land_plots },
        { name: t.navBuildings, count: overview.verified_counts.vacant_buildings },
        { name: t.navResources, count: overview.verified_counts.resources },
        { name: t.navIncentives, count: overview.verified_counts.incentives },
        { name: t.navLocalDemand, count: overview.verified_counts.local_demand },
        { name: t.navSuccessful, count: overview.verified_counts.successful_projects },
      ]
    : [];

  const renderPillarCard = (p: EconomyPillar) => {
    const isActive = p.key === selectedKey;
    const titleByKey: Record<string, string> = {
      construction: t.pillarConstruction,
      agriculture: t.pillarAgriculture,
      services: t.pillarServices,
      industry: t.pillarIndustry,
    };
    const chartEntry = donutData.find((d) => d.key === p.key);

    return (
      <Tilt3DCard key={p.key}>
        <div
          onClick={() => setSelectedKey(p.key)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && setSelectedKey(p.key)}
          className={`glass-panel rounded-3xl p-5 sm:p-6 cursor-pointer transition border ${
            isActive
              ? 'border-cyan-400/70 ring-2 ring-cyan-400/25 shadow-premium'
              : 'border-slate-200/80 dark:border-white/10 hover:border-emerald-400/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 rounded-full shrink-0 shadow-sm"
                style={{ backgroundColor: p.color, boxShadow: `0 0 12px ${p.color}` }}
              />
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {titleByKey[p.key] || pickLocalized(p as unknown as Record<string, unknown>, 'name', language)}
              </h3>
            </div>
            <VerificationBadge status={p.verification_status} />
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.sectorStats}
              </div>
              <div className="mt-0.5 text-xl font-extrabold text-slate-950 dark:text-cyan-300">
                {p.has_verified_data && p.primary_value
                  ? `${p.primary_value} ${p.primary_unit || ''}`
                  : t.notEntered}
              </div>
            </div>
            {chartEntry?.pct !== null && chartEntry?.pct !== undefined ? (
              <span
                className="rounded-xl px-2.5 py-1 text-xs font-extrabold text-white"
                style={{ backgroundColor: p.color }}
              >
                {chartEntry.pct}%
              </span>
            ) : (
              <span className="rounded-xl bg-slate-100 dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {t.projectsCountLabel}: {p.opportunities_count}
              </span>
            )}
          </div>

          {/* Sub-directions list */}
          <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {t.subDirections}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {p.sub_sectors.map((sub) => (
                <Link
                  key={sub.slug}
                  to={`/sectors/${sub.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/10 transition"
                >
                  {pickLocalized(sub as unknown as Record<string, unknown>, 'name', language)}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Link
              to={`/sectors/${p.slug}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-cyan-300 hover:underline"
            >
              {t.openSector} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </Tilt3DCard>
    );
  };

  return (
    <div>
      {/* CENTRAL ECONOMY DASHBOARD — SCREENSHOT REFERENCE ARCHITECTURE */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-100 via-white to-slate-50 dark:from-[#060d1f] dark:via-[#08152b] dark:to-[#060d1f] border-b border-slate-200/80 dark:border-cyan-400/15">
        {/* Subtle 3D Radial Lighting Orbs */}
        <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-cyan-500/10 dark:bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute top-24 right-1/4 h-72 w-72 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-pink-500/5 dark:bg-pink-500/15 blur-3xl" />

        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 relative z-10">
          {/* Top Executive Title & Action Strip */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-4xl mx-auto space-y-3"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-1 text-xs font-bold text-emerald-800 dark:text-cyan-300">
              <ShieldCheck className="h-4 w-4" />
              {t.heroBadge}
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              {t.heroTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              {t.heroSubtitle}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <Link
                to="/ai-consultant"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-neon hover:opacity-95 transition"
              >
                <Bot className="h-4 w-4" />
                {t.ctaConsultAI}
              </Link>
              <Link
                to="/sectors"
                className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/20 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white hover:border-emerald-400 transition"
              >
                <Layers className="h-4 w-4 text-emerald-600 dark:text-cyan-300" />
                {t.ctaExploreSectors}
              </Link>
              <Link
                to="/passport"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-amber-500/20 border border-slate-800 dark:border-amber-400/40 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white dark:text-amber-300 hover:opacity-90 transition"
              >
                <FileText className="h-4 w-4" />
                {t.ctaGeneratePassport}
              </Link>
            </div>
          </motion.div>

          {/* 3-COLUMN SYMMETRIC DONUT STAGE (Mobile: Donut on Top, Cards Below) */}
          <div className="mt-10 grid gap-6 lg:grid-cols-12 items-center">
            {/* LEFT CARDS: Qurilish + Qishloq xo'jaligi */}
            <div className="order-2 lg:order-1 lg:col-span-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              {leftPillars.map((p) => renderPillarCard(p))}
            </div>

            {/* CENTER DONUT CHART (Top on mobile via order-1) */}
            <div className="order-1 lg:order-2 lg:col-span-4 flex flex-col items-center">
              <div className="relative w-full max-w-[360px] aspect-square flex items-center justify-center rounded-full bg-white/70 dark:bg-[#0b1630]/80 border border-slate-200/80 dark:border-cyan-400/25 shadow-[0_24px_60px_rgba(6,182,212,0.18)] dark:shadow-[0_24px_70px_rgba(6,182,212,0.28)] backdrop-blur-xl p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <defs>
                      <filter id="donut3dShadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor={theme === 'dark' ? '#000000' : '#0f172a'} floodOpacity="0.28" />
                      </filter>
                    </defs>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="62%"
                      outerRadius="88%"
                      paddingAngle={4}
                      stroke="none"
                      style={{ filter: 'url(#donut3dShadow)', cursor: 'pointer' }}
                      onClick={(_, idx) => {
                        const item = donutData[idx];
                        if (item) setSelectedKey(item.key);
                      }}
                    >
                      {donutData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={entry.color}
                          opacity={entry.key === selectedKey ? 1 : 0.78}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(_val: unknown, _name: unknown, props: { payload?: { pct?: number | null; pillar?: EconomyPillar } }) => {
                        const p = props?.payload?.pillar;
                        if (!p) return '';
                        return p.has_verified_data && p.primary_value
                          ? `${p.primary_value} ${p.primary_unit || ''}`
                          : t.notEntered;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Center Overall Mirzaobod Metric */}
                <div className="pointer-events-none absolute inset-[22%] rounded-full flex flex-col items-center justify-center text-center px-4 bg-white/85 dark:bg-[#060d1f]/90 border border-slate-200/70 dark:border-white/10 shadow-inner">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-cyan-300">
                    Mirzaobod
                  </span>
                  <div className="mt-1 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                    {economy?.center_metric.has_verified_data && economy.center_metric.value_text
                      ? `${economy.center_metric.value_text} ${economy.center_metric.unit || ''}`
                      : t.notEntered}
                  </div>
                  <span className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                    {t.econCenterLabel}
                  </span>
                </div>
              </div>

              <p className="mt-3 text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center">
                {hasRealChartWeights ? t.econDonutSub : `${t.econDonutSub} • ${t.econStructuralNote}`}
              </p>

              {/* Selected Slice Quick Inspection Panel */}
              {activePillar && (
                <div className="mt-4 w-full glass-panel rounded-2xl p-4 text-xs space-y-2 border-cyan-400/35">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activePillar.color }} />
                      {pickLocalized(activePillar as unknown as Record<string, unknown>, 'name', language)}
                    </div>
                    <Link
                      to={`/sectors/${activePillar.slug}`}
                      className="font-bold text-emerald-700 dark:text-cyan-300 hover:underline inline-flex items-center gap-1"
                    >
                      {t.openSector} <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pickLocalized(activePillar as unknown as Record<string, unknown>, 'overview', language)}
                  </p>
                </div>
              )}
            </div>

            {/* RIGHT CARDS: Xizmatlar + Sanoat */}
            <div className="order-3 lg:col-span-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              {rightPillars.map((p) => renderPillarCard(p))}
            </div>
          </div>
        </div>
      </section>

      {/* BELOW FOLD: 3D CONCEPTUAL MODEL + 11 SECTORS + 6-SECTION OVERVIEW */}
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Conceptual 3D Mirzaobod Stage + Live Counts */}
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6">
            <Suspense
              fallback={
                <div className="h-[360px] rounded-3xl bg-emerald-950/20 animate-pulse flex items-center justify-center text-xs text-slate-400">
                  {t.loadingText}
                </div>
              }
            >
              <MirzaobodHero3D />
            </Suspense>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
              {t.sectionSectorsTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.sectionSectorsSub}</p>
            {overview && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: t.navOpportunities, val: overview.verified_counts.opportunities, to: '/opportunities' },
                  { label: t.navLandMap, val: overview.verified_counts.land_plots, to: '/land-plots' },
                  { label: t.navBuildings, val: overview.verified_counts.vacant_buildings, to: '/buildings' },
                  { label: t.navResources, val: overview.verified_counts.resources, to: '/resources' },
                  { label: t.navIncentives, val: overview.verified_counts.incentives, to: '/incentives' },
                  { label: t.navSuccessful, val: overview.verified_counts.successful_projects, to: '/successful-projects' },
                ].map((stat) => (
                  <Tilt3DCard key={stat.to}>
                    <Link
                      to={stat.to}
                      className="glass-panel rounded-2xl p-3.5 block hover:border-emerald-400/50 transition"
                    >
                      <div className="text-2xl font-extrabold text-emerald-700 dark:text-cyan-300">
                        {stat.val}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {stat.label}
                      </div>
                    </Link>
                  </Tilt3DCard>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 11 Mirzaobod Economic Sectors 3D Grid */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sectors.map((sec) => (
            <Tilt3DCard key={sec.id}>
              <Link
                to={`/sectors/${sec.slug}`}
                className="glass-panel rounded-2xl p-5 h-full flex flex-col justify-between block hover:border-emerald-400/60 transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-emerald-700 dark:text-cyan-300">
                      #{sec.display_order}
                    </span>
                    <VerificationBadge status={sec.verification_status} />
                  </div>
                  <h3 className="mt-2.5 text-sm font-extrabold text-slate-950 dark:text-white">
                    {pickLocalized(sec as unknown as Record<string, unknown>, 'name', language)}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {pickLocalized(sec as unknown as Record<string, unknown>, 'overview', language)}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-[11px] font-bold text-azure-700 dark:text-cyan-300">
                  <span>{t.openSector}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            </Tilt3DCard>
          ))}
        </section>

        {/* Problem & Solution + Indicators + AI & Benchmarks */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Tilt3DCard className="glass-panel rounded-3xl p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-950 dark:text-white">{t.section1Title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.section1Sub}</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex gap-2.5"><span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500 shrink-0" /><span>{t.section1Point1}</span></li>
              <li className="flex gap-2.5"><span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500 shrink-0" /><span>{t.section1Point2}</span></li>
              <li className="flex gap-2.5"><span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500 shrink-0" /><span>{t.section1Point3}</span></li>
            </ul>
          </Tilt3DCard>

          <Tilt3DCard className="glass-dark text-white rounded-3xl p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{t.section2Title}</h2>
                <p className="text-xs text-emerald-200/80">{t.section2Sub}</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-slate-200">
              <li className="flex gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" /><span>{t.section2Point1}</span></li>
              <li className="flex gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" /><span>{t.section2Point2}</span></li>
              <li className="flex gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" /><span>{t.section2Point3}</span></li>
            </ul>
          </Tilt3DCard>
        </div>

        {/* Data Sources + Main Indicators */}
        <section className="glass-panel rounded-3xl p-7 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 border border-emerald-400/30">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-950 dark:text-white">{t.section4Title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.section4Sub}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
              {(overview?.indicators || []).map((ind) => (
                <div
                  key={ind.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#0b1630]/80 p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {pickLocalized(ind as unknown as Record<string, unknown>, 'label', language)}
                      </span>
                      <VerificationBadge status={ind.verification_status} />
                    </div>
                    <div className="mt-3 text-lg font-extrabold text-slate-950 dark:text-cyan-300">
                      {ind.verification_status === 'pending_verification' ? t.notEntered : ind.value_text}
                      {ind.unit && ind.verification_status === 'verified' ? ` ${ind.unit}` : ''}
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">{ind.data_source}</p>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#0b1630]/80 p-5">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={registryChartData} margin={{ top: 8, right: 8, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>

        {/* Data Sources Quick Bar + AI Status + International Experience */}
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="glass-panel rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-950 dark:text-white">
              <Database className="h-4 w-4 text-emerald-600 dark:text-cyan-300" />
              {t.section3Title}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link to="/land-plots" className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 flex items-center gap-2 hover:border-emerald-400"><MapPin className="h-4 w-4 text-emerald-500" />{t.navLandMap}</Link>
              <Link to="/buildings" className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 flex items-center gap-2 hover:border-emerald-400"><Building2 className="h-4 w-4 text-cyan-500" />{t.navBuildings}</Link>
              <Link to="/resources" className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 flex items-center gap-2 hover:border-emerald-400"><Layers className="h-4 w-4 text-amber-500" />{t.navResources}</Link>
              <Link to="/incentives" className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 flex items-center gap-2 hover:border-emerald-400"><Landmark className="h-4 w-4 text-pink-500" />{t.navIncentives}</Link>
            </div>
          </section>

          <section className="glass-panel rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-950 dark:text-white">
              <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {t.section5Title}
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300">
              {overview?.ai_provider_configured ? `${t.aiProviderActive}: ${overview.ai_provider_name}` : t.aiProviderOff}
            </div>
            <Link to="/ai-consultant" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-cyan-400 dark:text-slate-950 px-4 py-2 text-xs font-bold text-white">
              <Bot className="h-4 w-4" /> {t.ctaConsultAI}
            </Link>
          </section>

          <section className="glass-panel rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-950 dark:text-white">
              <Globe className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              {t.section6Title}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {['Singapore EDB', 'Invest KOREA', 'Estonia e-Business', 'invest.gov.uz'].map((ref) => (
                <div key={ref} className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 font-bold">
                  {ref}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
