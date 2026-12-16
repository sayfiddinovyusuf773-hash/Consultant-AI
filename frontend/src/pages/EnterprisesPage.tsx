import React, { useEffect, useMemo, useState } from 'react';
import { Factory, Search, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { DistrictEnterprise } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const EnterprisesPage: React.FC = () => {
  const { language, t } = useApp();
  const [enterprises, setEnterprises] = useState<DistrictEnterprise[]>([]);
  const [sectorFilter, setSectorFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ enterprises: DistrictEnterprise[] }>('/public/enterprises')
      .then((res) => setEnterprises(res.enterprises || []))
      .catch(() => setEnterprises([]))
      .finally(() => setLoading(false));
  }, []);

  const sectors = useMemo(() => Array.from(new Set(enterprises.map((e) => e.sector))), [enterprises]);

  const filtered = useMemo(() => {
    return enterprises.filter((e) => {
      if (sectorFilter && e.sector !== sectorFilter) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        const blob = `${e.name} ${e.sector} ${e.mahalla || ''} ${e.activity_uz} ${e.activity_en} ${e.activity_ru}`.toLowerCase();
        if (!blob.includes(s)) return false;
      }
      return true;
    });
  }, [enterprises, sectorFilter, search]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-cyan-300">
            <Factory className="h-4 w-4" />
            {t.brandTag}
          </div>
          <h1 className="mt-1 text-3xl font-extrabold">{t.entTitle}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.entSub}</p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 pl-8 pr-3 py-2"
            />
          </div>
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 font-semibold"
          >
            <option value="">{t.allFilter}</option>
            {sectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 p-4 flex items-center gap-3 text-xs text-emerald-900 dark:text-emerald-200">
        <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>{t.entPrivacyNote}</span>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">{t.loadingText}</div>
      ) : filtered.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.entTitle} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ent) => (
            <div key={ent.id} className="glass-panel rounded-2xl p-6 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 font-bold text-cyan-800 dark:text-cyan-300">
                  {ent.sector}
                </span>
                <VerificationBadge status={ent.verification_status} />
              </div>
              <h2 className="text-lg font-extrabold text-slate-950 dark:text-white">{ent.name}</h2>
              <p className="text-slate-600 dark:text-slate-300">
                {pickLocalized(ent as unknown as Record<string, unknown>, 'activity', language)}
              </p>
              <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 space-y-1">
                <div><strong>Mahalla:</strong> {ent.mahalla || t.notEntered}</div>
                <div><strong>{t.entCapacity}:</strong> {ent.capacity_value ? `${ent.capacity_value} ${ent.unit}` : t.notEntered}</div>
                <div><strong>{t.entEmployees}:</strong> {ent.employees_range || t.notEntered}</div>
                <div className="text-[11px] text-slate-500">{ent.data_source} • {t.lastUpdated}: {new Date(ent.updated_at).toLocaleDateString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
