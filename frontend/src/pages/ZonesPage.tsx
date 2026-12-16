import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { InvestmentOpportunity, LandPlot, TerritoryProfile } from '../types';
import { pickLocalized } from '../i18n/translations';
import { MapMarkerItem, MirzaobodMap } from '../components/MirzaobodMap';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const ZonesPage: React.FC = () => {
  const { language, t } = useApp();
  const [profiles, setProfiles] = useState<TerritoryProfile[]>([]);
  const [lands, setLands] = useState<LandPlot[]>([]);
  const [opps, setOpps] = useState<InvestmentOpportunity[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiRequest<{ profiles: TerritoryProfile[] }>('/public/territory-profiles'),
      apiRequest<LandPlot[]>('/public/land-plots'),
      apiRequest<InvestmentOpportunity[]>('/public/opportunities'),
    ])
      .then(([pRes, lRes, oRes]) => {
        setProfiles(pRes.profiles || []);
        setLands(lRes || []);
        setOpps(oRes || []);
      })
      .catch(() => {
        setProfiles([]);
        setLands([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (typeFilter ? profiles.filter((p) => p.territory_type === typeFilter) : profiles),
    [profiles, typeFilter]
  );

  const markers: MapMarkerItem[] = useMemo(() => {
    const tMarkers: MapMarkerItem[] = filtered
      .filter((p) => typeof p.latitude === 'number' && typeof p.longitude === 'number')
      .map((p) => ({
        id: p.id,
        code: p.code,
        title: pickLocalized(p as unknown as Record<string, unknown>, 'name', language),
        subtitle: pickLocalized(p as unknown as Record<string, unknown>, 'specialization', language),
        type: 'territory',
        lat: p.latitude!,
        lng: p.longitude!,
      }));

    const lMarkers: MapMarkerItem[] = lands
      .filter((l) => typeof l.latitude === 'number' && typeof l.longitude === 'number')
      .map((l) => ({
        id: l.id,
        code: l.code,
        title: pickLocalized(l as unknown as Record<string, unknown>, 'title', language),
        subtitle: `${l.location_mahalla} • ${l.area_hectares ?? 'N/A'} ha`,
        type: 'land',
        lat: l.latitude!,
        lng: l.longitude!,
      }));

    return [...tMarkers, ...lMarkers];
  }, [filtered, lands, language]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-cyan-300">
            <MapPin className="h-4 w-4" />
            {t.brandTag}
          </div>
          <h1 className="mt-1 text-3xl font-extrabold">{t.zonesTitle}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.zonesSub}</p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { id: '', label: t.zonesAll },
            { id: 'mahalla', label: t.zonesMahalla },
            { id: 'industrial_zone', label: t.zonesIndustrial },
            { id: 'agro_cluster', label: t.zonesAgro },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-xl px-3.5 py-2 font-bold transition ${
                typeFilter === tab.id
                  ? 'bg-slate-900 text-white dark:bg-cyan-400 dark:text-slate-950'
                  : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/15'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <MirzaobodMap markers={markers} />

      {loading ? (
        <div className="text-sm text-slate-500">{t.loadingText}</div>
      ) : filtered.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.zonesTitle} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((zp) => (
            <div key={zp.id} className="glass-panel rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300 uppercase">
                  {zp.code} • {zp.territory_type.replace('_', ' ')}
                </span>
                <VerificationBadge status={zp.verification_status} />
              </div>
              <h2 className="text-lg font-extrabold">
                {pickLocalized(zp as unknown as Record<string, unknown>, 'name', language)}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {pickLocalized(zp as unknown as Record<string, unknown>, 'specialization', language)}
              </p>
              <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-white/10">
                <div><strong>{t.demoPopTrend}:</strong> {zp.population_count ? zp.population_count.toLocaleString() : t.notEntered}</div>
                <div><strong>Area:</strong> {zp.area_hectares ? `${zp.area_hectares} ha` : t.notEntered}</div>
                <div><strong>{t.sectorInfrastructure}:</strong> {zp.infrastructure_summary || t.notEntered}</div>
                <div className="text-[11px] text-slate-500">{zp.data_source} • {t.lastUpdated}: {new Date(zp.updated_at).toLocaleDateString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {opps.length > 0 && (
        <div className="glass-panel rounded-3xl p-6 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span><strong>{opps.length}</strong> {t.projectsCountLabel}</span>
          <Link to="/opportunities" className="font-bold text-emerald-700 dark:text-cyan-300 hover:underline">
            {t.ctaExploreOpps} →
          </Link>
        </div>
      )}
    </div>
  );
};
