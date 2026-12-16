import React, { useEffect, useState } from 'react';
import { Check, Plus, Send, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { DistrictIndicator, User } from '../../types';

type EntityType =
  | 'opportunities'
  | 'land-plots'
  | 'buildings'
  | 'resources'
  | 'incentives'
  | 'local-demand'
  | 'successful-projects';

const ENTITY_TABS: Array<{ id: EntityType; label: string }> = [
  { id: 'opportunities', label: 'Opportunities' },
  { id: 'land-plots', label: 'Land Plots' },
  { id: 'buildings', label: 'Vacant Buildings' },
  { id: 'resources', label: 'Resources' },
  { id: 'incentives', label: 'Incentives' },
  { id: 'local-demand', label: 'Local Demand' },
  { id: 'successful-projects', label: 'Successful Projects' },
];

export const ContentManagerPanel: React.FC<{ user: User }> = ({ user }) => {
  const [activeEntity, setActiveEntity] = useState<EntityType>('opportunities');
  const [records, setRecords] = useState<Array<Record<string, unknown>>>([]);
  const [indicators, setIndicators] = useState<DistrictIndicator[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Common form state across entities
  const [titleEn, setTitleEn] = useState('');
  const [titleUz, setTitleUz] = useState('');
  const [titleRu, setTitleRu] = useState('');
  const [titleZh, setTitleZh] = useState('');
  const [descEn, setDescEn] = useState('');
  const [sectorOrCategory, setSectorOrCategory] = useState('');
  const [code, setCode] = useState('');
  const [mahalla, setMahalla] = useState('');
  const [numericValue, setNumericValue] = useState('');
  const [lat, setLat] = useState('40.4844');
  const [lng, setLng] = useState('68.7072');
  const [sourceRef, setSourceRef] = useState('');
  const [extraText, setExtraText] = useState('');
  const [disclosureApproved, setDisclosureApproved] = useState(false);
  const [verifStatus, setVerifStatus] = useState<'verified' | 'estimated' | 'pending_verification'>('verified');

  const loadData = () => {
    apiRequest<Array<Record<string, unknown>>>(`/manage/${activeEntity}`, {}, true)
      .then(setRecords)
      .catch((e) => setError(e.message));
    apiRequest<DistrictIndicator[]>('/manage/indicators', {}, true)
      .then(setIndicators)
      .catch(() => undefined);
  };

  useEffect(() => {
    loadData();
    setShowCreate(false);
    setError(null);
  }, [activeEntity]);

  const buildPayload = (): Record<string, unknown> => {
    const baseTitles = {
      title_en: titleEn.trim(),
      title_uz: (titleUz || titleEn).trim(),
      title_ru: (titleRu || titleEn).trim(),
      title_zh: (titleZh || titleEn).trim(),
      verification_status: verifStatus,
      source_reference: sourceRef.trim() || null,
    };

    if (activeEntity === 'opportunities') {
      return {
        ...baseTitles,
        sector: sectorOrCategory.trim() || 'Agro-processing',
        description_en: descEn.trim(),
        description_uz: descEn.trim(),
        description_ru: descEn.trim(),
        description_zh: descEn.trim(),
        estimated_investment_usd: numericValue ? Number(numericValue) : null,
        land_or_building_ref: extraText.trim() || null,
      };
    }
    if (activeEntity === 'land-plots') {
      return {
        ...baseTitles,
        code: code.trim(),
        location_mahalla: mahalla.trim(),
        area_hectares: numericValue ? Number(numericValue) : null,
        zoning_type: sectorOrCategory.trim() || 'Industrial',
        utilities_summary: extraText.trim() || null,
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
      };
    }
    if (activeEntity === 'buildings') {
      return {
        ...baseTitles,
        code: code.trim(),
        location_mahalla: mahalla.trim(),
        total_area_sqm: numericValue ? Number(numericValue) : null,
        condition_summary: descEn.trim() || null,
        utilities_summary: extraText.trim() || null,
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
      };
    }
    if (activeEntity === 'resources') {
      return {
        ...baseTitles,
        category: sectorOrCategory || 'agriculture',
        annual_volume_or_count: numericValue || null,
        unit: extraText || null,
        seasonality_or_notes: descEn || null,
      };
    }
    if (activeEntity === 'incentives') {
      return {
        ...baseTitles,
        category: sectorOrCategory || 'tax_benefit',
        eligibility_summary: descEn.trim() || 'Subject to statutory criteria',
        terms_summary: extraText.trim() || 'Verified official terms',
        legal_reference: sourceRef.trim() || null,
      };
    }
    if (activeEntity === 'local-demand') {
      return {
        ...baseTitles,
        demand_type: sectorOrCategory || 'import_substitution',
        hs_or_category: extraText.trim() || null,
        aggregated_volume_or_value: numericValue || null,
      };
    }
    return {
      ...baseTitles,
      sector: sectorOrCategory.trim() || 'Agro-processing',
      status_label: 'operating',
      summary_en: descEn.trim(),
      summary_uz: descEn.trim(),
      summary_ru: descEn.trim(),
      summary_zh: descEn.trim(),
      public_disclosure_approved: disclosureApproved,
    };
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/manage/${activeEntity}`, {
        method: 'POST',
        body: JSON.stringify(buildPayload()),
      }, true);
      setNotice('Draft created. Submit for administrator approval before public disclosure.');
      setShowCreate(false);
      setTitleEn('');
      setTitleUz('');
      setTitleRu('');
      setTitleZh('');
      setDescEn('');
      setCode('');
      setMahalla('');
      setNumericValue('');
      setExtraText('');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Creation failed');
    }
  };

  const handleWorkflow = async (id: string, action: 'submit' | 'approve' | 'reject' | 'unpublish') => {
    setError(null);
    try {
      await apiRequest(`/manage/${activeEntity}/${id}/workflow`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          rejection_reason: action === 'reject' ? 'Returned for verification review' : undefined,
        }),
      }, true);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow transition failed');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/manage/${activeEntity}/${id}`, { method: 'DELETE' }, true);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleUpdateIndicator = async (ind: DistrictIndicator) => {
    const newVal = window.prompt(`Enter verified value for "${ind.label_en}":`, ind.value_text);
    if (!newVal) return;
    const newSrc = window.prompt('Enter official data source reference:', ind.data_source) || ind.data_source;
    try {
      await apiRequest(`/manage/indicators/${ind.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          value_text: newVal,
          unit: ind.unit,
          data_source: newSrc,
          verification_status: 'verified',
          is_public: true,
        }),
      }, true);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Indicator update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {ENTITY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveEntity(tab.id)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                activeEntity === tab.id
                  ? 'bg-forest-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
        >
          <Plus className="h-4 w-4" />
          New Record
        </button>
      </div>

      {error && <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}
      {notice && <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{notice}</div>}

      {showCreate && (
        <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-5 shadow-glass space-y-3 text-xs">
          <h3 className="text-sm font-bold text-forest-950">Create Draft ({activeEntity})</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title (EN) *" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={titleUz} onChange={(e) => setTitleUz(e.target.value)} placeholder="Title (UZ)" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={titleRu} onChange={(e) => setTitleRu(e.target.value)} placeholder="Title (RU)" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={titleZh} onChange={(e) => setTitleZh(e.target.value)} placeholder="Title (ZH)" className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {(activeEntity === 'land-plots' || activeEntity === 'buildings') && (
              <>
                <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Registry Code * (e.g. MRZ-L01)" className="rounded-lg border border-slate-200 px-3 py-2" />
                <input required value={mahalla} onChange={(e) => setMahalla(e.target.value)} placeholder="Mahalla / Location *" className="rounded-lg border border-slate-200 px-3 py-2" />
              </>
            )}

            {activeEntity === 'resources' ? (
              <select value={sectorOrCategory} onChange={(e) => setSectorOrCategory(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2">
                <option value="agriculture">agriculture</option>
                <option value="raw_material">raw_material</option>
                <option value="workforce">workforce</option>
              </select>
            ) : activeEntity === 'incentives' ? (
              <select value={sectorOrCategory} onChange={(e) => setSectorOrCategory(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2">
                <option value="tax_benefit">tax_benefit</option>
                <option value="bank_financing">bank_financing</option>
                <option value="government_program">government_program</option>
              </select>
            ) : activeEntity === 'local-demand' ? (
              <select value={sectorOrCategory} onChange={(e) => setSectorOrCategory(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2">
                <option value="import_substitution">import_substitution</option>
                <option value="government_procurement">government_procurement</option>
              </select>
            ) : (
              <input value={sectorOrCategory} onChange={(e) => setSectorOrCategory(e.target.value)} placeholder="Sector / Zoning" className="rounded-lg border border-slate-200 px-3 py-2" />
            )}

            <input value={numericValue} onChange={(e) => setNumericValue(e.target.value)} placeholder="Amount / Area (ha or sqm) / Volume" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={extraText} onChange={(e) => setExtraText(e.target.value)} placeholder="Utilities / Terms / Unit / Site Ref" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={sourceRef} onChange={(e) => setSourceRef(e.target.value)} placeholder="Official Source Reference" className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>

          {(activeEntity === 'land-plots' || activeEntity === 'buildings') && (
            <div className="grid grid-cols-2 gap-3">
              <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude (e.g. 40.4844)" className="rounded-lg border border-slate-200 px-3 py-2" />
              <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude (e.g. 68.7072)" className="rounded-lg border border-slate-200 px-3 py-2" />
            </div>
          )}

          <textarea
            rows={2}
            value={descEn}
            onChange={(e) => setDescEn(e.target.value)}
            placeholder="Description / Eligibility / Condition / Summary"
            className="w-full rounded-lg border border-slate-200 px-3 py-2"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <select
                value={verifStatus}
                onChange={(e) => setVerifStatus(e.target.value as typeof verifStatus)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5"
              >
                <option value="verified">verified</option>
                <option value="estimated">estimated</option>
                <option value="pending_verification">pending_verification</option>
              </select>
              {activeEntity === 'successful-projects' && (
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={disclosureApproved}
                    onChange={(e) => setDisclosureApproved(e.target.checked)}
                  />
                  Public disclosure consent verified
                </label>
              )}
            </div>
            <button type="submit" className="rounded-xl bg-forest-900 px-4 py-2 font-bold text-white hover:bg-forest-800">
              Save Draft
            </button>
          </div>
        </form>
      )}

      {/* Records Table */}
      <div className="glass-panel rounded-2xl p-5 shadow-glass overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">Title</th>
              <th className="py-2 pr-3">Verification</th>
              <th className="py-2 pr-3">Approval</th>
              <th className="py-2 pr-3">Public</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-slate-500">
                  No records in this module yet.
                </td>
              </tr>
            ) : (
              records.map((r) => {
                const id = String(r.id);
                const appStatus = String(r.approval_status);
                return (
                  <tr key={id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-3 font-semibold text-forest-950">
                      {String(r.title_en || r.code || id)}
                    </td>
                    <td className="py-2.5 pr-3">{String(r.verification_status)}</td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold">
                        {appStatus}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">{r.is_public ? 'Yes' : 'No'}</td>
                    <td className="py-2.5 flex flex-wrap gap-1.5">
                      {appStatus !== 'pending_approval' && appStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleWorkflow(id, 'submit')}
                          className="inline-flex items-center gap-1 rounded-lg bg-azure-50 px-2.5 py-1 font-semibold text-azure-700 hover:bg-azure-100"
                        >
                          <Send className="h-3 w-3" /> Submit
                        </button>
                      )}
                      {user.role === 'admin' && appStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleWorkflow(id, 'approve')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <Check className="h-3 w-3" /> Approve & Publish
                        </button>
                      )}
                      {user.role === 'admin' && appStatus === 'pending_approval' && (
                        <button
                          type="button"
                          onClick={() => handleWorkflow(id, 'reject')}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <X className="h-3 w-3" /> Reject
                        </button>
                      )}
                      {user.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleDelete(id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 font-semibold text-red-700 hover:bg-red-100"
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

      {/* District Indicators Management */}
      <div className="glass-panel rounded-2xl p-5 shadow-glass space-y-3">
        <h3 className="text-sm font-bold text-forest-950">Mirzaobod District Core Indicators</h3>
        <div className="grid gap-3 md:grid-cols-2">
          {indicators.map((ind) => (
            <div key={ind.id} className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-forest-950">{ind.label_en}</div>
                <div className="text-slate-600 mt-0.5">
                  Value: <strong>{ind.value_text}</strong> ({ind.approval_status})
                </div>
                <div className="text-[11px] text-slate-400">{ind.data_source}</div>
              </div>
              <button
                type="button"
                onClick={() => handleUpdateIndicator(ind)}
                className="rounded-lg border border-emerald-300 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-50 shrink-0"
              >
                Update
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
