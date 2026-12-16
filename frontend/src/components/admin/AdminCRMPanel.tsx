import React, { useEffect, useMemo, useState } from 'react';
import { Download, History, Inbox, MessageSquare, Search, X } from 'lucide-react';
import { apiRequest, downloadAuthFile } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { InquiryStatus, InvestorInquiry, User } from '../../types';

interface HistoryItem {
  id: string;
  actor_name: string;
  old_status?: string | null;
  new_status: string;
  note: string;
  created_at: string;
}

const STATUS_OPTIONS: InquiryStatus[] = [
  'new',
  'under_review',
  'assigned',
  'response_sent',
  'completed',
  'rejected',
];

export const AdminCRMPanel: React.FC<{ user: User; startDate: string; endDate: string }> = ({
  user,
  startDate,
  endDate,
}) => {
  const { language, t } = useApp();
  const [inquiries, setInquiries] = useState<InvestorInquiry[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [activeInquiry, setActiveInquiry] = useState<InvestorInquiry | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [newNote, setNewNote] = useState('');
  const [newStatusForNote, setNewStatusForNote] = useState<InquiryStatus | ''>('');

  const load = () => {
    const p = new URLSearchParams();
    if (statusFilter) p.set('status_filter', statusFilter);
    apiRequest<InvestorInquiry[]>(`/inquiries?${p.toString()}`, {}, true)
      .then(setInquiries)
      .catch(() => setInquiries([]));
    if (user.role === 'admin') {
      apiRequest<User[]>('/auth/staff-directory', {}, true).then(setStaff).catch(() => undefined);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const openDetail = (inq: InvestorInquiry) => {
    setActiveInquiry(inq);
    setNewStatusForNote(inq.status);
    apiRequest<HistoryItem[]>(`/inquiries/${inq.id}/history`, {}, true)
      .then(setHistory)
      .catch(() => setHistory([]));
  };

  const handleUpdate = async (id: string, patch: Record<string, unknown>) => {
    const updated = await apiRequest<InvestorInquiry>(`/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }, true);
    load();
    if (activeInquiry?.id === id) {
      setActiveInquiry(updated);
      apiRequest<HistoryItem[]>(`/inquiries/${id}/history`, {}, true).then(setHistory);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInquiry || !newNote.trim()) return;
    await apiRequest(`/inquiries/${activeInquiry.id}/notes`, {
      method: 'POST',
      body: JSON.stringify({
        note: newNote.trim(),
        status: newStatusForNote || undefined,
      }),
    }, true);
    setNewNote('');
    load();
    apiRequest<HistoryItem[]>(`/inquiries/${activeInquiry.id}/history`, {}, true).then(setHistory);
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return inquiries;
    const s = search.toLowerCase();
    return inquiries.filter((i) =>
      `${i.reference_code} ${i.investor_name} ${i.organization || ''} ${i.country || ''} ${i.sector_interest || ''} ${i.email}`
        .toLowerCase()
        .includes(s)
    );
  }, [inquiries, search]);

  const exportUrl = (fmt: 'pdf' | 'xlsx') => {
    const p = new URLSearchParams({ report_type: 'investor_inquiries', format: fmt, language });
    if (startDate) p.set('start_date', startDate);
    if (endDate) p.set('end_date', endDate);
    return `/admin/reports/export?${p.toString()}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Inbox className="h-5 w-5 text-emerald-700" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Investor Inquiry CRM</h2>
            <p className="text-xs text-slate-500">Full inquiry lifecycle, employee assignment, and communication history</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, investor, sector..."
              className="rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>{st.replace('_', ' ')}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => downloadAuthFile(exportUrl('pdf'), `mirzaobod_inquiries_${language}.pdf`)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs font-bold hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-rose-600" /> {t.exportPDF}
          </button>
          <button
            type="button"
            onClick={() => downloadAuthFile(exportUrl('xlsx'), `mirzaobod_inquiries_${language}.xlsx`)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs font-bold hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-emerald-700" /> {t.exportExcel}
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">ID</th>
              <th className="py-2 pr-3">Investor / Company</th>
              <th className="py-2 pr-3">Country / Lang</th>
              <th className="py-2 pr-3">Sector / Amount</th>
              <th className="py-2 pr-3">QR Source</th>
              <th className="py-2 pr-3">Assigned</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-6 text-center text-slate-400">No inquiries found.</td>
              </tr>
            ) : (
              filtered.map((inq) => (
                <tr key={inq.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3 font-extrabold text-slate-900">{inq.reference_code}</td>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-slate-900">{inq.investor_name}</div>
                    <div className="text-[11px] text-slate-500">{inq.organization || inq.email}</div>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div>{inq.country || 'Not provided'}</div>
                    <div className="uppercase text-[10px] font-bold text-slate-500">{inq.preferred_language}</div>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div>{inq.sector_interest || '-'}</div>
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      {inq.investment_amount_usd ? `$${inq.investment_amount_usd.toLocaleString()}` : '-'}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3">{inq.qr_source_slug || '-'}</td>
                  <td className="py-2.5 pr-3">
                    {user.role === 'admin' ? (
                      <select
                        value={inq.assigned_to_id || ''}
                        onChange={(e) => handleUpdate(inq.id, { assigned_to_id: e.target.value })}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                      >
                        <option value="">Unassigned</option>
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>{s.full_name}</option>
                        ))}
                      </select>
                    ) : (
                      <span>{inq.assigned_to_id ? 'Assigned' : 'Pool'}</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <select
                      value={inq.status}
                      onChange={(e) => handleUpdate(inq.id, { status: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => openDetail(inq)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#072219] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0c3629]"
                    >
                      <MessageSquare className="h-3 w-3" /> History
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* CRM Communication History Modal */}
      {activeInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-w-2xl w-full rounded-3xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-extrabold text-base text-slate-900">
                  {activeInquiry.reference_code} — {activeInquiry.investor_name}
                </div>
                <div className="text-slate-500">
                  {activeInquiry.email} {activeInquiry.phone ? `• ${activeInquiry.phone}` : ''} • Created {new Date(activeInquiry.created_at).toLocaleString()}
                </div>
              </div>
              <button type="button" onClick={() => setActiveInquiry(null)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
              <div><strong>Company:</strong> {activeInquiry.organization || 'Not provided'} • <strong>Country:</strong> {activeInquiry.country || 'Not provided'}</div>
              <div><strong>Planned Investment:</strong> {activeInquiry.investment_amount_usd ? `$${activeInquiry.investment_amount_usd.toLocaleString()}` : 'Not provided'} • <strong>Sector:</strong> {activeInquiry.sector_interest || '-'}</div>
              <p className="pt-1 text-slate-800">{activeInquiry.message}</p>
            </div>

            <form onSubmit={handleAddNote} className="space-y-2 border-t border-slate-200 pt-3">
              <div className="font-bold text-slate-800">Record Communication / Status Note</div>
              <textarea
                rows={2}
                required
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Log phone call, email response, or site inspection update..."
                className="w-full rounded-xl border border-slate-200 p-2.5"
              />
              <div className="flex items-center justify-between gap-2">
                <select
                  value={newStatusForNote}
                  onChange={(e) => setNewStatusForNote(e.target.value as InquiryStatus)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 font-semibold"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>{st.replace('_', ' ')}</option>
                  ))}
                </select>
                <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700">
                  Save Communication Entry
                </button>
              </div>
            </form>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <History className="h-4 w-4 text-emerald-700" />
                Communication & Status Timeline
              </div>
              {history.map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-100 bg-slate-50 p-2.5">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <strong>{h.actor_name}</strong>
                    <span>{new Date(h.created_at).toLocaleString()}</span>
                  </div>
                  <div className="mt-1 text-slate-800">{h.note}</div>
                  <div className="mt-0.5 text-[10px] font-bold text-emerald-800 uppercase">
                    {h.old_status ? `${h.old_status} → ` : ''}{h.new_status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
