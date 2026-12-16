import React, { useEffect, useState } from 'react';
import { Check, Edit3, FileUp, History, Layers, Plus, Send, X } from 'lucide-react';
import { apiRequest, getStoredToken } from '../../services/api';
import { EconomicSector, User, VerificationStatus } from '../../types';
import { useApp } from '../../context/AppContext';

export const AdminSectorsPanel: React.FC<{ user: User }> = ({ user }) => {
  const { language, t } = useApp();
  const [sectors, setSectors] = useState<EconomicSector[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [slug, setSlug] = useState('');
  const [displayOrder, setDisplayOrder] = useState('12');
  const [nameUz, setNameUz] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameRu, setNameRu] = useState('');
  const [overviewUz, setOverviewUz] = useState('');
  const [overviewEn, setOverviewEn] = useState('');
  const [overviewRu, setOverviewRu] = useState('');
  const [infraUz, setInfraUz] = useState('');
  const [infraEn, setInfraEn] = useState('');
  const [infraRu, setInfraRu] = useState('');
  const [rawUz, setRawUz] = useState('');
  const [rawEn, setRawEn] = useState('');
  const [rawRu, setRawRu] = useState('');
  const [statsText, setStatsText] = useState('[]');
  const [chartText, setChartText] = useState('[]');
  const [sourceRef, setSourceRef] = useState('');
  const [verifStatus, setVerifStatus] = useState<VerificationStatus>('pending_verification');

  const [historyRows, setHistoryRows] = useState<Array<{
    id: string;
    actor_email: string;
    action: string;
    snapshot_summary: string;
    created_at: string;
  }> | null>(null);

  const load = () => {
    apiRequest<EconomicSector[]>('/manage/sectors', {}, true)
      .then(setSectors)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setSlug('');
    setDisplayOrder(String(sectors.length + 1).padStart(2, '0'));
    setNameUz('');
    setNameEn('');
    setNameRu('');
    setOverviewUz('');
    setOverviewEn('');
    setOverviewRu('');
    setInfraUz('');
    setInfraEn('');
    setInfraRu('');
    setRawUz('');
    setRawEn('');
    setRawRu('');
    setStatsText('[]');
    setChartText('[]');
    setSourceRef('');
    setVerifStatus('pending_verification');
    setShowForm(true);
  };

  const openEdit = (s: EconomicSector) => {
    setEditingId(s.id);
    setSlug(s.slug);
    setDisplayOrder(s.display_order);
    setNameUz(s.name_uz);
    setNameEn(s.name_en);
    setNameRu(s.name_ru);
    setOverviewUz(s.overview_uz);
    setOverviewEn(s.overview_en);
    setOverviewRu(s.overview_ru);
    setInfraUz(s.infrastructure_uz || '');
    setInfraEn(s.infrastructure_en || '');
    setInfraRu(s.infrastructure_ru || '');
    setRawUz(s.raw_materials_uz || '');
    setRawEn(s.raw_materials_en || '');
    setRawRu(s.raw_materials_ru || '');
    setStatsText(JSON.stringify(s.statistics_json || [], null, 2));
    setChartText(JSON.stringify(s.chart_data_json || [], null, 2));
    setSourceRef(s.source_reference || '');
    setVerifStatus(s.verification_status);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    let parsedStats = [];
    let parsedChart = [];
    try {
      parsedStats = statsText.trim() ? JSON.parse(statsText) : [];
      parsedChart = chartText.trim() ? JSON.parse(chartText) : [];
    } catch {
      setError('Invalid JSON in Statistics or Chart Data');
      return;
    }

    const payload = {
      slug: slug.trim(),
      display_order: displayOrder.trim(),
      icon_name: 'Layers',
      name_uz: nameUz.trim(),
      name_en: nameEn.trim(),
      name_ru: nameRu.trim(),
      overview_uz: overviewUz.trim(),
      overview_en: overviewEn.trim(),
      overview_ru: overviewRu.trim(),
      infrastructure_uz: infraUz.trim() || null,
      infrastructure_en: infraEn.trim() || null,
      infrastructure_ru: infraRu.trim() || null,
      raw_materials_uz: rawUz.trim() || null,
      raw_materials_en: rawEn.trim() || null,
      raw_materials_ru: rawRu.trim() || null,
      statistics_json: parsedStats,
      chart_data_json: parsedChart,
      verification_status: verifStatus,
      source_reference: sourceRef.trim() || null,
    };

    try {
      if (editingId) {
        await apiRequest(`/manage/sectors/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }, true);
        setNotice(t.saveChanges);
      } else {
        await apiRequest('/manage/sectors', {
          method: 'POST',
          body: JSON.stringify(payload),
        }, true);
        setNotice(t.saveDraft);
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save error');
    }
  };

  const handleWorkflow = async (id: string, action: 'submit' | 'approve' | 'reject') => {
    const reason = action === 'reject' ? window.prompt(t.rejectBtn, '') || undefined : undefined;
    await apiRequest(`/manage/sectors/${id}/workflow`, {
      method: 'POST',
      body: JSON.stringify({ action, rejection_reason: reason }),
    }, true);
    load();
  };

  const handleDocUpload = async (id: string, file?: File) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('document', file);
    const token = getStoredToken();
    await fetch(`/api/manage/sectors/${id}/document`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.tabSectors}</h2>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" /> {t.newRecord}
        </button>
      </div>

      {error && <div className="rounded-xl bg-red-500/10 border border-red-400/30 p-3 text-xs text-red-600 dark:text-red-300">{error}</div>}
      {notice && <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3 text-xs text-emerald-800 dark:text-emerald-300">{notice}</div>}

      {showForm && (
        <form onSubmit={handleSave} className="rounded-2xl bg-white dark:bg-navy-900 border border-emerald-400/30 p-5 shadow-sm space-y-3 text-xs">
          <div className="grid sm:grid-cols-4 gap-3">
            <input required value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug (e.g. agriculture)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input required value={nameUz} onChange={(e) => setNameUz(e.target.value)} placeholder="Nomi (UZ) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input required value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Name (EN) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input required value={nameRu} onChange={(e) => setNameRu(e.target.value)} placeholder="Название (RU) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <textarea rows={2} required value={overviewUz} onChange={(e) => setOverviewUz(e.target.value)} placeholder="Tavsif (UZ) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 p-2" />
            <textarea rows={2} required value={overviewEn} onChange={(e) => setOverviewEn(e.target.value)} placeholder="Overview (EN) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 p-2" />
            <textarea rows={2} required value={overviewRu} onChange={(e) => setOverviewRu(e.target.value)} placeholder="Описание (RU) *" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 p-2" />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <input value={infraUz} onChange={(e) => setInfraUz(e.target.value)} placeholder="Infratuzilma (UZ)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input value={infraEn} onChange={(e) => setInfraEn(e.target.value)} placeholder="Infrastructure (EN)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input value={infraRu} onChange={(e) => setInfraRu(e.target.value)} placeholder="Инфраструктура (RU)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <input value={rawUz} onChange={(e) => setRawUz(e.target.value)} placeholder="Xomashyo (UZ)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input value={rawEn} onChange={(e) => setRawEn(e.target.value)} placeholder="Raw materials (EN)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
            <input value={rawRu} onChange={(e) => setRawRu(e.target.value)} placeholder="Сырье (RU)" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-2" />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Statistics JSON ([{"{\"label_uz\",\"label_en\",\"label_ru\",\"value\",\"unit\"}"}])</label>
              <textarea rows={3} value={statsText} onChange={(e) => setStatsText(e.target.value)} className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 p-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Chart Data JSON ([{"{\"label\",\"value\"}"}])</label>
              <textarea rows={3} value={chartText} onChange={(e) => setChartText(e.target.value)} className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 p-2" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-3">
              <input value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} placeholder="Order" className="w-20 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-2.5 py-1.5" />
              <input value={sourceRef} onChange={(e) => setSourceRef(e.target.value)} placeholder="Source Reference" className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-3 py-1.5" />
              <select value={verifStatus} onChange={(e) => setVerifStatus(e.target.value as VerificationStatus)} className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-2.5 py-1.5">
                <option value="verified">verified</option>
                <option value="estimated">estimated</option>
                <option value="pending_verification">pending_verification</option>
              </select>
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
            <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
              <th className="py-2 pr-3">#</th>
              <th className="py-2 pr-3">{t.sectorLabel}</th>
              <th className="py-2 pr-3">Verification</th>
              <th className="py-2 pr-3">Approval</th>
              <th className="py-2 pr-3">{t.lastUpdated}</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sectors.map((s) => (
              <tr key={s.id} className="border-b border-slate-100 dark:border-white/5">
                <td className="py-2.5 pr-3 font-bold">{s.display_order}</td>
                <td className="py-2.5 pr-3 font-bold">
                  {(s[`name_${language}` as keyof EconomicSector] as string) || s.name_uz}
                </td>
                <td className="py-2.5 pr-3">{s.verification_status}</td>
                <td className="py-2.5 pr-3"><span className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 font-bold">{s.approval_status}</span></td>
                <td className="py-2.5 pr-3">{new Date(s.updated_at).toLocaleDateString()}</td>
                <td className="py-2.5 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => openEdit(s)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 px-2 py-1 font-semibold">
                    <Edit3 className="h-3 w-3" /> {t.editBtn}
                  </button>
                  <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 px-2 py-1 font-semibold cursor-pointer">
                    <FileUp className="h-3 w-3 text-sky-600" /> Doc
                    <input type="file" className="hidden" onChange={(e) => handleDocUpload(s.id, e.target.files?.[0])} />
                  </label>
                  {s.approval_status !== 'pending_approval' && s.approval_status !== 'approved' && (
                    <button type="button" onClick={() => handleWorkflow(s.id, 'submit')} className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-1 font-semibold text-sky-700 dark:text-sky-300">
                      <Send className="h-3 w-3" /> {t.submitApproval}
                    </button>
                  )}
                  {user.role === 'admin' && s.approval_status !== 'approved' && (
                    <button type="button" onClick={() => handleWorkflow(s.id, 'approve')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
                      <Check className="h-3 w-3" /> {t.approvePublish}
                    </button>
                  )}
                  {user.role === 'admin' && s.approval_status === 'pending_approval' && (
                    <button type="button" onClick={() => handleWorkflow(s.id, 'reject')} className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-1 font-semibold text-amber-700 dark:text-amber-300">
                      <X className="h-3 w-3" /> {t.rejectBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const rows = await apiRequest<NonNullable<typeof historyRows>>(`/manage/sectors/${s.id}/history`, {}, true);
                      setHistoryRows(rows);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 px-2 py-1 font-semibold"
                  >
                    <History className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {historyRows && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-navy-900 p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-sm">{t.historyBtn}</div>
              <button type="button" onClick={() => setHistoryRows(null)} className="rounded-lg p-1"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {historyRows.map((h) => (
                <div key={h.id} className="rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-white/10 p-2.5">
                  <div className="flex justify-between text-[11px] text-slate-500"><strong>{h.actor_email}</strong><span>{new Date(h.created_at).toLocaleString()}</span></div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-300 uppercase">{h.action}</div>
                  <div>{h.snapshot_summary}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
