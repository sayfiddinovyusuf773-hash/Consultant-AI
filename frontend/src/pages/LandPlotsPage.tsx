import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { LandPlot } from '../types';
import { pickLocalized } from '../i18n/translations';
import { MirzaobodMap, MapMarkerItem } from '../components/MirzaobodMap';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const LandPlotsPage: React.FC = () => {
  const { language, t } = useApp();
  const [plots, setPlots] = useState<LandPlot[]>([]);
  const [zoningFilter, setZoningFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<LandPlot[]>('/public/land-plots')
      .then(setPlots)
      .catch(() => setPlots([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (zoningFilter ? plots.filter((p) => p.zoning_type === zoningFilter) : plots),
    [plots, zoningFilter]
  );

  const markers: MapMarkerItem[] = useMemo(
    () =>
      filtered
        .filter((p) => typeof p.latitude === 'number' && typeof p.longitude === 'number')
        .map((p) => ({
          id: p.id,
          code: p.code,
          title: pickLocalized(p as unknown as Record<string, unknown>, 'title', language),
          subtitle: `${p.location_mahalla} • ${p.area_hectares ?? 'N/A'} ha`,
          type: 'land',
          lat: p.latitude!,
          lng: p.longitude!,
        })),
    [filtered, language]
  );

  const zoningTypes = useMemo(() => Array.from(new Set(plots.map((p) => p.zoning_type))), [plots]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <MapPin className="h-4 w-4" />
            Mirzaobod District GIS Cadastre
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navLandMap}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Interactive OpenStreetMap view of approved public investment land plots in Mirzaobod District.
          </p>
        </div>

        <select
          value={zoningFilter}
          onChange={(e) => setZoningFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Zoning Categories</option>
          {zoningTypes.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
      </div>

      <MirzaobodMap markers={markers} />

      {loading ? (
        <div className="text-sm text-slate-500">Loading Mirzaobod land registry...</div>
      ) : filtered.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.navLandMap} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((plot) => (
            <div key={plot.id} className="glass-panel rounded-2xl p-6 shadow-glass">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                  {plot.code}
                </span>
                <VerificationBadge status={plot.verification_status} />
              </div>
              <h2 className="mt-3 text-lg font-bold text-forest-950">
                {pickLocalized(plot as unknown as Record<string, unknown>, 'title', language)}
              </h2>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <div><strong>Mahalla / Zone:</strong> {plot.location_mahalla}</div>
                <div><strong>Area:</strong> {plot.area_hectares ? `${plot.area_hectares} ha` : 'Pending measurement'}</div>
                <div><strong>Zoning:</strong> {plot.zoning_type}</div>
                <div><strong>Utilities:</strong> {plot.utilities_summary || 'Pending verification'}</div>
                <div><strong>Tenure Terms:</strong> {plot.tenure_terms || 'Subject to auction/allocation rules'}</div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <Link
                  to={`/contact?entityType=land_plot&entityId=${plot.id}`}
                  className="inline-flex items-center rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 transition"
                >
                  Request Plot Inspection
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
