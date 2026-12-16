import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Beef,
  Blocks,
  Compass,
  Cpu,
  Factory,
  Fish,
  GraduationCap,
  Layers,
  PackageCheck,
  Sprout,
  Sun,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { EconomicSector } from '../types';
import { pickLocalized } from '../i18n/translations';
import { Tilt3DCard } from '../components/three/Tilt3DCard';
import { VerificationBadge } from '../components/StatusBadge';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Sprout,
  PackageCheck,
  Beef,
  Fish,
  Factory,
  Blocks,
  Truck,
  Sun,
  Compass,
  GraduationCap,
  Cpu,
  Layers,
};

export const SectorsPage: React.FC = () => {
  const { language, t } = useApp();
  const [sectors, setSectors] = useState<EconomicSector[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<EconomicSector[]>('/public/sectors')
      .then(setSectors)
      .catch(() => setSectors([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-[#04140f] via-[#072219] to-[#0b1f3a] text-white p-8 shadow-premium border border-emerald-400/20">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
          {t.brandTag}
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold">{t.sectionSectorsTitle}</h1>
        <p className="mt-2 text-sm text-slate-200 max-w-2xl">{t.sectionSectorsSub}</p>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500 dark:text-slate-400">{t.loadingText}</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sectors.map((sec) => {
            const Icon = ICON_MAP[sec.icon_name] || Layers;
            return (
              <Tilt3DCard key={sec.id}>
                <Link
                  to={`/sectors/${sec.slug}`}
                  className="glass-panel rounded-3xl p-6 h-full flex flex-col justify-between block hover:border-emerald-400/60 transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                        <Icon className="h-5 w-5" />
                      </div>
                      <VerificationBadge status={sec.verification_status} />
                    </div>
                    <div className="mt-4 text-[11px] font-bold text-slate-400">#{sec.display_order}</div>
                    <h2 className="mt-1 text-lg font-extrabold text-forest-950 dark:text-white">
                      {pickLocalized(sec as unknown as Record<string, unknown>, 'name', language)}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                      {pickLocalized(sec as unknown as Record<string, unknown>, 'overview', language)}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t.lastUpdated}: {new Date(sec.updated_at).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                      {t.openSector} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </Tilt3DCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
