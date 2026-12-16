import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Compass,
  Factory,
  Landmark,
  MapPin,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { DistrictResource, PublicOverview } from '../types';
import { Tilt3DCard } from '../components/three/Tilt3DCard';

export const WhyMirzaobodPage: React.FC = () => {
  const { t } = useApp();
  const [overview, setOverview] = useState<PublicOverview | null>(null);
  const [workforce, setWorkforce] = useState<DistrictResource[]>([]);

  useEffect(() => {
    apiRequest<PublicOverview>('/public/overview').then(setOverview).catch(() => setOverview(null));
    apiRequest<DistrictResource[]>('/public/resources?category=workforce')
      .then(setWorkforce)
      .catch(() => setWorkforce([]));
  }, []);

  const cards = [
    {
      icon: Compass,
      title: t.whyGeo,
      summary: 'Mirzaobod District, Sirdaryo Region (40.4844° N, 68.7072° E) — OpenStreetMap verified coordinates.',
      link: '/zones',
    },
    {
      icon: Landmark,
      title: t.whyEcon,
      summary: `${overview?.verified_counts.incentives ?? 0} verified incentives & ${overview?.verified_counts.local_demand ?? 0} aggregated demand records.`,
      link: '/economy',
    },
    {
      icon: Truck,
      title: t.whyTransport,
      summary: t.subNavLogistics,
      link: '/sectors/logistics-transport',
    },
    {
      icon: Users,
      title: t.whyLabor,
      summary: workforce.length > 0 ? `${workforce.length} verified workforce registry entries.` : t.notEntered,
      link: '/demography',
    },
    {
      icon: Factory,
      title: t.whyIndustry,
      summary: `${overview?.verified_counts.land_plots ?? 0} land plots • ${overview?.verified_counts.vacant_buildings ?? 0} vacant buildings.`,
      link: '/sectors/industry-manufacturing',
    },
    {
      icon: Sparkles,
      title: t.whyOpps,
      summary: `${overview?.verified_counts.opportunities ?? 0} approved public investment opportunities.`,
      link: '/opportunities',
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-[#060d1f] via-[#072219] to-[#0b1f3a] text-white p-8 shadow-premium border border-cyan-400/20">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
          <MapPin className="h-4 w-4" />
          {t.brandTag}
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold">{t.whyTitle}</h1>
        <p className="mt-2 text-sm text-slate-300 max-w-2xl">{t.whySub}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/ai-consultant" className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950">
            <Bot className="h-4 w-4" /> {t.ctaConsultAI}
          </Link>
          <Link to="/contact" className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/20 px-5 py-2.5 text-xs font-semibold text-white">
            {t.ctaSubmitInquiry}
          </Link>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Tilt3DCard key={c.title}>
              <Link to={c.link} className="glass-panel rounded-3xl p-6 h-full flex flex-col justify-between block hover:border-cyan-400/50 transition">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-cyan-300 border border-emerald-400/30">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold">{c.title}</h2>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{c.summary}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-end text-xs font-bold text-emerald-700 dark:text-cyan-300">
                  {t.detailsBtn} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </div>
              </Link>
            </Tilt3DCard>
          );
        })}
      </div>
    </div>
  );
};
