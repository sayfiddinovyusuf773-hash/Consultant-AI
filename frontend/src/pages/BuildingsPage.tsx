import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { VacantBuilding } from '../types';
import { pickLocalized } from '../i18n/translations';
import { MirzaobodMap, MapMarkerItem } from '../components/MirzaobodMap';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const BuildingsPage: React.FC = () => {
  const { language, t } = useApp();
  const [buildings, setBuildings] = useState<VacantBuilding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<VacantBuilding[]>('/public/buildings')
      .then(setBuildings)
      .catch(() => setBuildings([]))
      .finally(() => setLoading(false));
  }, []);

  const markers: MapMarkerItem[] = useMemo(
    () =>
      buildings
        .filter((b) => typeof b.latitude === 'number' && typeof b.longitude === 'number')
        .map((b) => ({
          id: b.id,
          code: b.code,
          title: pickLocalized(b as unknown as Record<string, unknown>, 'title', language),
          subtitle: `${b.location_mahalla} • ${b.total_area_sqm ?? 'N/A'} sqm`,
          type: 'building',
          lat: b.latitude!,
          lng: b.longitude!,
        })),
    [buildings, language]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-azure-700">
          <Building2 className="h-4 w-4" />
          Mirzaobod Vacant Facilities
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navBuildings}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Approved vacant industrial and commercial buildings in Mirzaobod District with infrastructure metadata.
        </p>
      </div>

      <MirzaobodMap markers={markers} heightClass="h-[360px]" />

      {loading ? (
        <div className="text-sm text-slate-500">Loading vacant buildings...</div>
      ) : buildings.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.navBuildings} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {buildings.map((b) => (
            <div key={b.id} className="glass-panel rounded-2xl p-6 shadow-glass">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-azure-50 px-2.5 py-1 text-xs font-bold text-azure-700">
                  {b.code}
                </span>
                <VerificationBadge status={b.verification_status} />
              </div>
              <h2 className="mt-3 text-lg font-bold text-forest-950">
                {pickLocalized(b as unknown as Record<string, unknown>, 'title', language)}
              </h2>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <div><strong>Location:</strong> {b.location_mahalla}</div>
                <div><strong>Total Area:</strong> {b.total_area_sqm ? `${b.total_area_sqm} sqm` : 'Pending measurement'}</div>
                <div><strong>Condition:</strong> {b.condition_summary || 'Pending inspection'}</div>
                <div><strong>Utilities:</strong> {b.utilities_summary || 'Pending verification'}</div>
                <div><strong>Terms:</strong> {b.ownership_or_lease_terms || 'Contact responsible employee'}</div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <Link
                  to={`/contact?entityType=vacant_building&entityId=${b.id}`}
                  className="inline-flex items-center rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 transition"
                >
                  Inquire About Facility
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
