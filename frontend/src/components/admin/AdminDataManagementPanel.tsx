import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Edit3,
  FileUp,
  History,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, getStoredToken } from '../../services/api';
import { DistrictIndicator, PropertyAvailabilityStatus, User } from '../../types';

export type ManagedEntityType =
  | 'opportunities'
  | 'land-plots'
  | 'buildings'
  | 'resources'
  | 'incentives'
  | 'local-demand'
  | 'successful-projects';

interface RevisionRow {
  id: string;
  actor_email: string;
  action: string;
  snapshot_summary: string;
  created_at: string;
}

export const AdminDataManagementPanel: React.FC<{
  user: User;
  allowedEntities: ManagedEntityType[];
  panelTitle: string;
  showIndicators?: boolean;
}> = ({ user, allowedEntities, panelTitle, showIndicators = false }) => {
  const [activeEntity, setActiveEntity] = useState<ManagedEntityType>(allowedEntities[0]);
  const [records, setRecords] = useState<Array<Record<string, unknown>>>([]);
  const [indicators, setIndicators] = useState<DistrictIndicator[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [historyRows, setHistoryRows] = useState<RevisionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Form fields
  const [titleEn, setTitleEn] = useState('');
  const [titleUz, setTitleUz] = useState('');
  const [titleRu, setTitleRu] = useState('');
  const [titleZh, setTitleZh] = useState('');
  const [descEn, setDescEn] = useState('');
  const [sectorOrCategory, setSectorOrCategory] = useState('');
  const [code, setCode] = useState('');
  const [mahalla, setMahalla] = useState('');
  const [numericValue, setNumericValue] = useState('');
  const [extraText, setExtraText] = useState('');
  const [extraText2, setExtraText2] = useState('');
  const [lat, setLat] = useState('40.4844');
  const [lng, setLng] = useState('68.7072');
  const [availabilityStatus, setAvailabilityStatus] = useState<PropertyAvailabilityStatus>('pending_verification');
  const [responsibleEmpId, setResponsibleEmpId] = useState('');
  const [sourceRef, setSourceRef] = useState('');
  const [disclosureApproved, setDisclosureApproved] = useState(false);
  const [verifStatus, setVerifStatus] = useState<'verified' | 'estimated' | 'pending_verification'>('verified');

  useEffect(() => {
    if (!allowedEntities.includes(activeEntity)) {
      setActiveEntity(allowedEntities[0]);
    }
  }, [allowedEntities]);

  const load = () => {
    apiRequest<Array<Record<string, unknown>>>(`/manage/${activeEntity}`, {}, true)
      .then(setRecords)
      .catch((e) => setError(e.message));
    if (showIndicators) {
      apiRequest<DistrictIndicator[]>('/manage/indicators', {}, true)
        .then(setIndicators)
        .catch(() => undefined);
    }
    if (user.role === 'admin') {
      apiRequest<User[]>('/auth/staff-directory', {}, true).then(setStaff).catch(() => undefined);
    }
  };

  useEffect(() => {
    load();
    setShowForm(false);
    setEditingId(null);
    setError(null);
  }, [activeEntity]);

  const resetForm = () => {
    setEditingId(null);
    setTitleEn('');
    setTitleUz('');
    setTitleRu('');
    setTitleZh('');
    setDescEn('');
    setSectorOrCategory('');
    setCode('');
    setMahalla('');
    setNumericValue('');
    setExtraText('');
    setExtraText2('');
    setLat('40.4844');
    setLng('68.7072');
    setAvailabilityStatus('pending_verification');
    setResponsibleEmpId('');
    setSourceRef('');
    setDisclosureApproved(false);
    setVerifStatus('verified');
  };

  const openEdit = (r: Record<string, unknown>) => {
    setEditingId(String(r.id));
    setTitleEn(String(r.title_en || ''));
    setTitleUz(String(r.title_uz || ''));
    setTitleRu(String(r.title_ru || ''));
    setTitleZh(String(r.title_zh || ''));
    setDescEn(String(r.description_en || r.condition_summary || r.seasonality_or_notes || r.eligibility_summary || r.summary_en || ''));
    setSectorOrCategory(String(r.sector || r.zoning_type || r.category || r.demand_type || ''));
    setCode(String(r.code || ''));
    setMahalla(String(r.location_mahalla || ''));
    setNumericValue(String(r.estimated_investment_usd ?? r.area_hectares ?? r.total_area_sqm ?? r.annual_volume_or_count ?? r.aggregated_volume_or_value ?? ''));
    setExtraText(String(r.land_or_building_ref || r.utilities_summary || r.unit || r.terms_summary || r.hs_or_category || ''));
    setExtraText2(String(r.infrastructure_info || r.tenure_terms || r.ownership_or_lease_terms || r.legal_reference || ''));
    setLat(String(r.latitude ?? '40.4844'));
    setLng(String(r.longitude ?? '68.7072'));
    setAvailabilityStatus((r.availability_status as PropertyAvailabilityStatus) || 'pending_verification');
    setResponsibleEmpId(String(r.responsible_employee_id || ''));
    setSourceRef(String(r.source_reference || ''));
    setDisclosureApproved(Boolean(r.public_disclosure_approved));
    setVerifStatus((r.verification_status as typeof verifStatus) || 'pending_verification');
    setShowForm(true);
  };

  const buildPayload = (): Record<string, unknown> => {
    const base = {
      title_en: titleEn.trim(),
      title_uz: (titleUz || titleEn).trim(),
      title_ru: (titleRu || titleEn).trim(),
      title_zh: (titleZh || titleEn).trim(),
      verification_status: verifStatus,
      source_reference: sourceRef.trim() || null,
    };

    if (activeEntity === 'opportunities') {
      return {
        ...base,
        sector: sectorOrCategory.trim() || 'Agro-processing',
        description_en: descEn.trim(),
        description_uz: descEn.trim(),
        description_ru: descEn.trim(),
        description_zh: descEn.trim(),
        estimated_investment_usd: numericValue ? Number(numericValue) : null,
        land_or_building_ref: extraText.trim() || null,
        infrastructure_info: extraText2.trim() || null,
      };
    }
    if (activeEntity === 'land-plots') {
      return {
        ...base,
        code: code.trim(),
        location_mahalla: mahalla.trim(),
        area_hectares: numericValue ? Number(numericValue) : null,
        zoning_type: sectorOrCategory.trim() || 'Industrial',
        utilities_summary: extraText.trim() || null,
        tenure_terms: extraText2.trim() || null,
        availability_status: verifStatus === 'verified' ? availabilityStatus : 'pending_verification',
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
      };
    }
    if (activeEntity === 'buildings') {
      return {
        ...base,
        code: code.trim(),
        location_mahalla: mahalla.trim(),
        total_area_sqm: numericValue ? Number(numericValue) : null,
        condition_summary: descEn.trim() || null,
        utilities_summary: extraText.trim() || null,
        ownership_or_lease_terms: extraText2.trim() || null,
        availability_status: verifStatus === 'verified' ? availabilityStatus : 'pending_verification',
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
      };
    }
    if (activeEntity === 'resources') {
      return {
        ...base,
        category: sectorOrCategory || 'agriculture',
        annual_volume_or_count: numericValue || null,
        unit: extraText || null,
        seasonality_or_notes: descEn || null,
        responsible_employee_id: responsibleEmpId || null,
      };
    }
    if (activeEntity === 'incentives') {
      return {
        ...base,
        category: sectorOrCategory || 'tax_benefit',
        eligibility_summary: descEn.trim() || 'Subject to statutory criteria',
        terms_summary: extraText.trim() || 'Verified official terms',
        legal_reference: extraText2.trim() || sourceRef.trim() || null,
        responsible_employee_id: responsibleEmpId || null,
      };
    }
    if (activeEntity === 'local-demand') {
      return {
        ...base,
        demand_type: sectorOrCategory || 'import_substitution',
        hs_or_category: extraText.trim() || null,
        aggregated_volume_or_value: numericValue || null,
        responsible_employee_id: responsibleEmpId || null,
      };
    }
    return {
      ...base,
      sector: sectorOrCategory.trim() || 'Agro-processing',
      status_label: 'operating',
      summary_en: descEn.trim(),
      summary_uz: descEn.trim(),
      summary_ru: descEn.trim(),
      summary_zh: descEn.trim(),
      public_disclosure_approved: disclosureApproved,
    };
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (editingId) {
        await apiRequest(`/manage/${activeEntity}/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(buildPayload()),
        }, true);
        setNotice('Record updated and logged in revision history.');
      } else {
        await apiRequest(`/manage/${activeEntity}`, {
          method: 'POST',
          body: JSON.stringify(buildPayload()),
        }, true);
        setNotice('Draft created. Submit for administrator approval before public release.');
      }
      setShowForm(false);
      resetForm();
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const handleWorkflow = async (id: string, action: 'submit' | 'approve' | 'reject' | 'publish' | 'archive') => {
    setError(null);
    try {
      const reason =
        action === 'reject'
          ? window.prompt('Reason for rejection / revision:', 'Needs official verification reference') || undefined
          : undefined;
      await apiRequest(`/manage/${activeEntity}/${id}/workflow`, {
        method: 'POST',
        body: JSON.stringify({ action, rejection_reason: reason }),
      }, true);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow failed');
    }
  };

  const handleDocUpload = async (id: string, file: File | undefined) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('document', file);
    const token = getStoredToken();
    const res = await fetch(`/api/manage/${activeEntity}/${id}/document`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    if (!res.ok) {
      setError('Document upload failed');
      return;
    }
    setNotice(`Supporting document "${file.name}" attached.`);
    load();
  };

  const openHistory = async (id: string) => {
    const rows = await apiRequest<RevisionRow[]>(`/manage/${activeEntity}/${id}/history`, {}, true);
    setHistoryRows(rows);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this record permanently?')) return;
    await apiRequest(`/manage/${activeEntity}/${id}`, { method: 'DELETE' }, true);
    load();
  };

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter && String(r.approval_status) !== statusFilter) return false;
      if (search.trim()) {
        const blob = `${r.title_en || ''} ${r.code || ''} ${r.sector || ''} ${r.location_mahalla || ''}`.toLowerCase();
        if (!blob.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [records, statusFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{panelTitle}</h2>
          <p className="text-xs text-slate-500">
            Unverified properties cannot be marked available; employee edits require administrator approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          New Record
        </button>
      </div>

      {allowedEntities.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {allowedEntities.map((ent) => (
            <button
              key={ent}
              type="button"
              onClick={() => setActiveEntity(ent)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                activeEntity === ent
                  ? 'bg-[#072219] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {ent.replace('-', ' ').toUpperCase()}
            </button>
          ))}
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, code, sector..."
            className="rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
        >
          <option value="">All Workflow Statuses</option>
          <option value="draft">draft</option>
          <option value="pending_approval">pending_approval</option>
          <option value="approved">approved</option>
          <option value="rejected">rejected</option>
          <option value="archived">archived</option>
        </select>
      </div>

      {error && <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}
      {notice && <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{notice}</div>}

      {showForm && (
        <form onSubmit={handleSave} className="rounded-2xl bg-white border border-emerald-200 p-5 shadow-sm space-y-3 text-xs">
          <div className="font-bold text-sm text-slate-900">
            {editingId ? `Edit ${activeEntity}` : `Create ${activeEntity}`}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title (EN) *" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={titleUz} onChange={(e) => setTitleUz(e.target.value)} placeholder="Title (UZ)" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={titleRu} onChange={(e) => setTitleRu(e.target.value)} placeholder="Title (RU)" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={titleZh} onChange={(e) => setTitleZh(e.target.value)} placeholder="Title (ZH)" className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {(activeEntity === 'land-plots' || activeEntity === 'buildings') && (
              <>
                <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Registry Code *" className="rounded-lg border border-slate-200 px-3 py-2" />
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

            <input value={numericValue} onChange={(e) => setNumericValue(e.target.value)} placeholder="Investment USD / Area / Volume" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={extraText} onChange={(e) => setExtraText(e.target.value)} placeholder="Utilities / Site Ref / Terms / Unit" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={extraText2} onChange={(e) => setExtraText2(e.target.value)} placeholder="Infrastructure / Lease / Legal Basis" className="rounded-lg border border-slate-200 px-3 py-2" />
            <input value={sourceRef} onChange={(e) => setSourceRef(e.target.value)} placeholder="Official Data Source *" className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>

          {(activeEntity === 'land-plots' || activeEntity === 'buildings') && (
            <div className="grid sm:grid-cols-3 gap-3">
              <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude" className="rounded-lg border border-slate-200 px-3 py-2" />
              <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude" className="rounded-lg border border-slate-200 px-3 py-2" />
              <select
                value={availabilityStatus}
                onChange={(e) => setAvailabilityStatus(e.target.value as PropertyAvailabilityStatus)}
                className="rounded-lg border border-slate-200 px-3 py-2"
              >
                <option value="pending_verification">pending_verification</option>
                <option value="available">available (only if verified)</option>
                <option value="reserved">reserved</option>
                <option value="allocated">allocated</option>
              </select>
            </div>
          )}

          {['resources', 'incentives', 'local-demand'].includes(activeEntity) && user.role === 'admin' && staff.length > 0 && (
            <select
              value={responsibleEmpId}
              onChange={(e) => setResponsibleEmpId(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2"
            >
              <option value="">Assign Responsible Employee (defaults to creator)</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.full_name} ({s.role})</option>
              ))}
            </select>
          )}

          <textarea rows={2} value={descEn} onChange={(e) => setDescEn(e.target.value)} placeholder="Description / Eligibility / Condition / Summary" className="w-full rounded-lg border border-slate-200 px-3 py-2" />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <select value={verifStatus} onChange={(e) => setVerifStatus(e.target.value as typeof verifStatus)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
                <option value="verified">verified</option>
                <option value="estimated">estimated</option>
                <option value="pending_verification">pending_verification</option>
              </select>
              {activeEntity === 'successful-projects' && (
                <label className="flex items-center gap-1.5 font-semibold">
                  <input type="checkbox" checked={disclosureApproved} onChange={(e) => setDisclosureApproved(e.target.checked)} />
                  Public disclosure consent verified
                </label>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#072219] px-4 py-2 font-bold text-white hover:bg-[#0c3629]">
                {editingId ? 'Save Changes' : 'Create Draft'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">Title / Code</th>
              <th className="py-2 pr-3">Data Source</th>
              <th className="py-2 pr-3">Verification</th>
              <th className="py-2 pr-3">Approval</th>
              <th className="py-2 pr-3">Updated</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="py-6 text-center text-slate-400">No records match current filter.</td></tr>
            ) : (
              filtered.map((r) => {
                const id = String(r.id);
                const appStatus = String(r.approval_status);
                return (
                  <tr key={id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-3">
                      <div className="font-bold text-slate-900">{String(r.title_en || r.code || id)}</div>
                      {r.document_original_name ? (
                        <div className="text-[10px] text-sky-700">Doc: {String(r.document_original_name)}</div>
                      ) : null}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{String(r.source_reference || 'Pending source')}</td>
                    <td className="py-2.5 pr-3">{String(r.verification_status)}</td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold">{appStatus}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-[11px] text-slate-500">
                      {r.updated_at ? new Date(String(r.updated_at)).toLocaleDateString() : '-'}
                    </td>
                    <td className="py-2.5 flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => openEdit(r)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50">
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      {['opportunities', 'land-plots', 'buildings'].includes(activeEntity) && (
                        <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-semibold cursor-pointer hover:bg-slate-50">
                          <FileUp className="h-3 w-3 text-sky-600" /> Doc
                          <input type="file" className="hidden" onChange={(e) => handleDocUpload(id, e.target.files?.[0])} />
                        </label>
                      )}
                      {appStatus !== 'pending_approval' && appStatus !== 'approved' && (
                        <button type="button" onClick={() => handleWorkflow(id, 'submit')} className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 font-semibold text-sky-700 hover:bg-sky-100">
                          <Send className="h-3 w-3" /> Submit
                        </button>
                      )}
                      {user.role === 'admin' && appStatus !== 'approved' && (
                        <button type="button" onClick={() => handleWorkflow(id, 'approve')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 font-semibold text-emerald-700 hover:bg-emerald-100">
                          <Check className="h-3 w-3" /> Approve & Publish
                        </button>
                      )}
                      {user.role === 'admin' && appStatus === 'pending_approval' && (
                        <button type="button" onClick={() => handleWorkflow(id, 'reject')} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 font-semibold text-amber-800 hover:bg-amber-100">
                          <X className="h-3 w-3" /> Reject
                        </button>
                      )}
                      {user.role === 'admin' && appStatus !== 'archived' && (
                        <button type="button" onClick={() => handleWorkflow(id, 'archive')} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-200">
                          <Archive className="h-3 w-3" /> Archive
                        </button>
                      )}
                      <button type="button" onClick={() => openHistory(id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50">
                        <History className="h-3 w-3" />
                      </button>
                      {user.role === 'admin' && (
                        <button type="button" onClick={() => handleDelete(id)} className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 font-semibold text-red-700 hover:bg-red-100">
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

      {showIndicators && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900">District Indicators</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {indicators.map((ind) => (
              <div key={ind.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">{ind.label_en}</div>
                  <div className="text-slate-600">{ind.value_text} ({ind.approval_status})</div>
                  <div className="text-[11px] text-slate-400">{ind.data_source}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const val = window.prompt(`Verified value for ${ind.label_en}:`, ind.value_text);
                    if (!val) return;
                    const src = window.prompt('Data source:', ind.data_source) || ind.data_source;
                    await apiRequest(`/manage/indicators/${ind.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ value_text: val, unit: ind.unit, data_source: src, verification_status: 'verified', is_public: true }),
                    }, true);
                    load();
                  }}
                  className="rounded-lg border border-emerald-300 px-3 py-1 font-bold text-emerald-800 hover:bg-emerald-50"
                >
                  Update
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {historyRows && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-w-lg w-full rounded-3xl bg-white p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-sm text-slate-900">Modification & Approval History</div>
              <button type="button" onClick={() => setHistoryRows(null)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            {historyRows.length === 0 ? (
              <p className="text-slate-500">No revisions recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {historyRows.map((h) => (
                  <div key={h.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <strong>{h.actor_email}</strong>
                      <span>{new Date(h.created_at).toLocaleString()}</span>
                    </div>
                    <div className="mt-1 font-semibold text-emerald-800 uppercase">{h.action}</div>
                    <div className="text-slate-700">{h.snapshot_summary}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
