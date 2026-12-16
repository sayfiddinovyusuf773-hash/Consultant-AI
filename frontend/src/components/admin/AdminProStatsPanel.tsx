import React, { useEffect, useState } from 'react';
import { Check, Edit3, Plus, Send, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { TimeSeriesDomain, User, VerificationStatus } from '../../types';
import { useApp } from '../../context/AppContext';

export type ProEntityType = 'time-series' | 'territory-profiles' | 'enterprises' | 'strategy-targets';

export const AdminProStatsPanel: React.FC<{ user: User; initialTab?: ProEntityType }> = ({
  user,
  initialTab = 'time-series',
}) => {
  const { t } = useApp();
  const [tab, setTab] = useState<ProEntityType>(initialTab);
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Shared & specific form fields
  const [domain, setDomain] = useState<TimeSeriesDomain>('economy_gdp');
  const [metricKey, setMetricKey] = useState('');
  const [year, setYear] = useState('2025');
  const [titleUz, setTitleUz] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleRu, setTitleRu] = useState('');
  const [val1, setVal1] = useState('');
  const [val2, setVal2] = useState('');
  const [val3, setVal3] = useState('');
  const [unit, setUnit] = useState('');
  const [dataSource, setDataSource] = useState('');
  const [code, setCode] = useState('');
  const [territoryType, setTerritoryType] = useState<'mahalla' | 'industrial_zone' | 'agro_cluster'>('mahalla');
  const [lat, setLat] = useState('40.4844');
  const [lng, setLng] = useState('68.7072');
  const [extra1, setExtra1] = useState('');
  const [extra2, setExtra2] = useState('');
  const [extra3, setExtra3] = useState('');
  const [disclosureApproved, setDisclosureApproved] = useState(false);
  const [verifStatus, setVerifStatus] = useState<VerificationStatus>('verified');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const load = () => {
    setError(null);
    apiRequest<Array<Record<string, unknown>>>(`/manage/${tab}`, {}, true)
      .then(setRows)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    setShowForm(false);
    setEditingId(null);
  }, [tab]);

  const resetForm = () => {
    setEditingId(null);
    setMetricKey('');
    setYear(tab === 'strategy-targets' ? '2030' : '2025');
    setTitleUz('');
    setTitleEn('');
    setTitleRu('');
    setVal1('');
    setVal2('');
    setVal3('');
    setUnit('');
    setDataSource('');
    setCode('');
    setExtra1('');
    setExtra2('');
    setExtra3('');
    setDisclosureApproved(false);
    setVerifStatus('verified');
  };

  const openEdit = (r: Record<string, unknown>) => {
    setEditingId(String(r.id));
    setYear(String(r.year ?? '2025'));
    setUnit(String(r.unit ?? ''));
    setDataSource(String(r.data_source ?? ''));
    setVerifStatus((r.verification_status as VerificationStatus) || 'pending_verification');

    if (tab === 'time-series') {
      setDomain((r.domain as TimeSeriesDomain) || 'economy_gdp');
      setMetricKey(String(r.metric_key || ''));
      setTitleUz(String(r.title_uz || ''));
      setTitleEn(String(r.title_en || ''));
      setTitleRu(String(r.title_ru || ''));
      setVal1(String(r.value ?? ''));
      setVal2(r.secondary_value !== null && r.secondary_value !== undefined ? String(r.secondary_value) : '');
    } else if (tab === 'territory-profiles') {
      setCode(String(r.code || ''));
      setTerritoryType((r.territory_type as typeof territoryType) || 'mahalla');
      setTitleUz(String(r.name_uz || ''));
      setTitleEn(String(r.name_en || ''));
      setTitleRu(String(r.name_ru || ''));
      setVal1(r.population_count !== null && r.population_count !== undefined ? String(r.population_count) : '');
      setVal2(r.area_hectares !== null && r.area_hectares !== undefined ? String(r.area_hectares) : '');
      setExtra1(String(r.specialization_uz || ''));
      setExtra2(String(r.specialization_en || ''));
      setExtra3(String(r.specialization_ru || ''));
      setMetricKey(String(r.infrastructure_summary || ''));
      setLat(String(r.latitude ?? '40.4844'));
      setLng(String(r.longitude ?? '68.7072'));
    } else if (tab === 'enterprises') {
      setTitleUz(String(r.name || ''));
      setCode(String(r.sector || ''));
      setExtra1(String(r.activity_uz || ''));
      setExtra2(String(r.activity_en || ''));
      setExtra3(String(r.activity_ru || ''));
      setMetricKey(String(r.mahalla || ''));
      setVal1(String(r.capacity_value || ''));
      setVal2(String(r.employees_range || ''));
      setDisclosureApproved(Boolean(r.public_disclosure_approved));
    } else {
      setExtra1(String(r.pillar_uz || ''));
      setExtra2(String(r.pillar_en || ''));
      setExtra3(String(r.pillar_ru || ''));
      setTitleUz(String(r.target_name_uz || ''));
      setTitleEn(String(r.target_name_en || ''));
      setTitleRu(String(r.target_name_ru || ''));
      setVal1(r.baseline_value !== null && r.baseline_value !== undefined ? String(r.baseline_value) : '');
      setVal2(r.current_value !== null && r.current_value !== undefined ? String(r.current_value) : '');
      setVal3(r.target_value !== null && r.target_value !== undefined ? String(r.target_value) : '');
    }
    setShowForm(true);
  };

  const buildPayload = (): Record<string, unknown> => {
    const baseMeta = {
      year: Number(year) || 2025,
      unit: unit.trim() || 'units',
      data_source: dataSource.trim(),
      verification_status: verifStatus,
    };

    if (tab === 'time-series') {
      return {
        ...baseMeta,
        domain,
        metric_key: metricKey.trim() || 'metric',
        title_uz: titleUz.trim(),
        title_en: (titleEn || titleUz).trim(),
        title_ru: (titleRu || titleUz).trim(),
        value: Number(val1),
        secondary_value: val2 ? Number(val2) : null,
      };
    }
    if (tab === 'territory-profiles') {
      return {
        ...baseMeta,
        code: code.trim(),
        territory_type: territoryType,
        name_uz: titleUz.trim(),
        name_en: (titleEn || titleUz).trim(),
        name_ru: (titleRu || titleUz).trim(),
        population_count: val1 ? Number(val1) : null,
        area_hectares: val2 ? Number(val2) : null,
        specialization_uz: extra1.trim() || titleUz.trim(),
        specialization_en: (extra2 || extra1 || titleEn || titleUz).trim(),
        specialization_ru: (extra3 || extra1 || titleRu || titleUz).trim(),
        infrastructure_summary: metricKey.trim() || null,
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
      };
    }
    if (tab === 'enterprises') {
      return {
        ...baseMeta,
        name: titleUz.trim(),
        sector: code.trim() || 'Agro-processing',
        activity_uz: extra1.trim() || 'Ishlab chiqarish',
        activity_en: (extra2 || extra1 || 'Production').trim(),
        activity_ru: (extra3 || extra1 || 'Производство').trim(),
        mahalla: metricKey.trim() || null,
        capacity_value: val1.trim() || null,
        employees_range: val2.trim() || null,
        public_disclosure_approved: disclosureApproved,
      };
    }
    return {
      ...baseMeta,
      pillar_uz: extra1.trim() || 'Strategik ustun',
      pillar_en: (extra2 || extra1 || 'Strategic Pillar').trim(),
      pillar_ru: (extra3 || extra1 || 'Стратегическое направление').trim(),
      target_name_uz: titleUz.trim(),
      target_name_en: (titleEn || titleUz).trim(),
      target_name_ru: (titleRu || titleUz).trim(),
      baseline_year: 2025,
      baseline_value: val1 ? Number(val1) : null,
      current_value: val2 ? Number(val2) : null,
      target_value: val3 ? Number(val3) : null,
    };
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (editingId) {
        await apiRequest(`/manage/${tab}/${editingId}`, { method: 'PUT', body: JSON.stringify(buildPayload()) }, true);
        setNotice(t.saveChanges);
      } else {
        await apiRequest(`/manage/${tab}`, { method: 'POST', body: JSON.stringify(buildPayload()) }, true);
        setNotice(t.saveDraft);
      }
      setShowForm(false);
      resetForm();
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleWorkflow = async (id: string, action: 'submit' | 'approve' | 'reject') => {
    setError(null);
    try {
      await apiRequest(`/manage/${tab}/${id}/workflow`, { method: 'POST', body: JSON.stringify({ action }) }, true);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'time-series' as ProEntityType, label: t.tabTimeSeries },
            { id: 'territory-profiles' as ProEntityType, label: t.tabTerritories },
            { id: 'enterprises' as ProEntityType, label: t.tabEnterprises },
            { id: 'strategy-targets' as ProEntityType, label: t.tabStrategy2030 },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === item.id
                  ? 'bg-[#072219] text-white dark:bg-cyan-400 dark:text-slate-950'
                  : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/15'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" /> {t.newRecord}
        </button>
      </div>

      {error && <div className="rounded-xl bg-red-500/10 border border-red-400/30 p-3 text-xs text-red-600 dark:text-red-300">{error}</div>}
      {notice && <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3 text-xs text-emerald-800 dark:text-emerald-300">{notice}</div>}

      {showForm && (
        <form onSubmit={handleSave} className="rounded-2xl bg-white dark:bg-navy-900 border border-emerald-400/30 p-5 shadow-sm space-y-3 text-xs">
          {tab === 'time-series' && (
            <div className="grid sm:grid-cols-3 gap-3">
              <select value={domain} onChange={(e) => setDomain(e.target.value as TimeSeriesDomain)} className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2">
                <option value="economy_gdp">economy_gdp</option>
                <option value="investment_dynamics">investment_dynamics</option>
                <option value="export_import">export_import</option>
                <option value="industrial_output">industrial_output</option>
                <option value="demography_population">demography_population</option>
                <option value="demography_structure">demography_structure</option>
              </select>
              <input required value={metricKey} onChange={(e) => setMetricKey(e.target.value)} placeholder="Metric key (e.g. gdp_growth) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
              <input required type="number" value={year} onChange={(e) => setYear(e.target.value)} placeholder="Year *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            </div>
          )}

          {tab === 'territory-profiles' && (
            <div className="grid sm:grid-cols-4 gap-3">
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (MRZ-MFY-01) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
              <select value={territoryType} onChange={(e) => setTerritoryType(e.target.value as typeof territoryType)} className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2">
                <option value="mahalla">mahalla</option>
                <option value="industrial_zone">industrial_zone</option>
                <option value="agro_cluster">agro_cluster</option>
              </select>
              <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
              <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-3">
            <input required value={titleUz} onChange={(e) => setTitleUz(e.target.value)} placeholder={tab === 'enterprises' ? 'Enterprise Name *' : 'Title / Name (UZ) *'} className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            {tab !== 'enterprises' ? (
              <>
                <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title / Name (EN)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
                <input value={titleRu} onChange={(e) => setTitleRu(e.target.value)} placeholder="Title / Name (RU)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
              </>
            ) : (
              <>
                <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Sector *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
                <input value={metricKey} onChange={(e) => setMetricKey(e.target.value)} placeholder="Mahalla" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
              </>
            )}
          </div>

          {tab !== 'time-series' && (
            <div className="grid sm:grid-cols-3 gap-3">
              <input value={extra1} onChange={(e) => setExtra1(e.target.value)} placeholder="Specialization / Activity / Pillar (UZ)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
              <input value={extra2} onChange={(e) => setExtra2(e.target.value)} placeholder="(EN)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
              <input value={extra3} onChange={(e) => setExtra3(e.target.value)} placeholder="(RU)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            </div>
          )}

          <div className="grid sm:grid-cols-4 gap-3">
            <input required={tab === 'time-series'} value={val1} onChange={(e) => setVal1(e.target.value)} placeholder={tab === 'time-series' ? 'Value *' : tab === 'strategy-targets' ? 'Baseline Value' : 'Population / Capacity'} className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input value={val2} onChange={(e) => setVal2(e.target.value)} placeholder={tab === 'time-series' ? 'Secondary Value' : tab === 'strategy-targets' ? 'Current Value' : 'Area ha / Employees'} className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            {tab === 'strategy-targets' && (
              <input value={val3} onChange={(e) => setVal3(e.target.value)} placeholder="2030 Target Value" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            )}
            <input required value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit (e.g. %, mln USD) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input required value={dataSource} onChange={(e) => setDataSource(e.target.value)} placeholder="Official Data Source *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <select value={verifStatus} onChange={(e) => setVerifStatus(e.target.value as VerificationStatus)} className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-2.5 py-1.5">
                <option value="verified">verified</option>
                <option value="estimated">estimated</option>
                <option value="pending_verification">pending_verification</option>
              </select>
              {tab === 'enterprises' && (
                <label className="flex items-center gap-1.5 font-semibold">
                  <input type="checkbox" checked={disclosureApproved} onChange={(e) => setDisclosureApproved(e.target.checked)} />
                  Public disclosure consent verified
                </label>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2 font-semibold">{t.clearBtn}</button>
              <button type="submit" className="rounded-xl bg-[#072219] px-4 py-2 font-bold text-white">{editingId ? t.saveChanges : t.saveDraft}</button>
            </div>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 p-4 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
              <th className="py-2 pr-3">Title / Name</th>
              <th className="py-2 pr-3">Year</th>
              <th className="py-2 pr-3">Data Source</th>
              <th className="py-2 pr-3">Approval</th>
              <th className="py-2 pr-3">{t.lastUpdated}</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={6} className="py-6 text-center text-slate-400">{t.notEntered}</td></tr>
            ) : (
              rows.map((r) => {
                const id = String(r.id);
                const appStatus = String(r.approval_status);
                const label = String(r.title_uz || r.name_uz || r.name || r.target_name_uz || id);
                return (
                  <tr key={id} className="border-b border-slate-100 dark:border-white/5">
                    <td className="py-2.5 pr-3 font-bold">{label}</td>
                    <td className="py-2.5 pr-3">{String(r.year || '-')}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{String(r.data_source || '-')}</td>
                    <td className="py-2.5 pr-3"><span className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 font-bold">{appStatus}</span></td>
                    <td className="py-2.5 pr-3">{r.updated_at ? new Date(String(r.updated_at)).toLocaleDateString() : '-'}</td>
                    <td className="py-2.5 flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => openEdit(r)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 px-2 py-1 font-semibold">
                        <Edit3 className="h-3 w-3" /> {t.editBtn}
                      </button>
                      {appStatus !== 'pending_approval' && appStatus !== 'approved' && (
                        <button type="button" onClick={() => handleWorkflow(id, 'submit')} className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-1 font-semibold text-sky-700 dark:text-sky-300">
                          <Send className="h-3 w-3" /> {t.submitApproval}
                        </button>
                      )}
                      {user.role === 'admin' && appStatus !== 'approved' && (
                        <button type="button" onClick={() => handleWorkflow(id, 'approve')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
                          <Check className="h-3 w-3" /> {t.approvePublish}
                        </button>
                      )}
                      {user.role === 'admin' && appStatus === 'pending_approval' && (
                        <button type="button" onClick={() => handleWorkflow(id, 'reject')} className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-1 font-semibold text-amber-700 dark:text-amber-300">
                          <X className="h-3 w-3" /> {t.rejectBtn}
                        </button>
                      )}
                      {user.role === 'admin' && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('Delete permanently?')) return;
                            await apiRequest(`/manage/${tab}/${id}`, { method: 'DELETE' }, true);
                            load();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2 py-1 font-semibold text-red-700 dark:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
