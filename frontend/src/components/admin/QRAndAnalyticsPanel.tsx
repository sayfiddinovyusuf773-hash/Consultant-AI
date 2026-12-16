import React, { useEffect, useState } from 'react';
import { QrCode, Download, Edit3, BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../services/api';
import { AnalyticsSummary, LeadershipQRItem, User } from '../../types';

export const QRAndAnalyticsPanel: React.FC<{ user: User }> = ({ user }) => {
  const [qrs, setQrs] = useState<LeadershipQRItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  const load = () => {
    apiRequest<LeadershipQRItem[]>('/qr/list', {}, true).then(setQrs).catch(() => undefined);
    apiRequest<AnalyticsSummary>('/analytics/summary', {}, true).then(setAnalytics).catch(() => undefined);
  };

  useEffect(() => {
    load();
  }, []);

  const handleEditOfficial = async (qr: LeadershipQRItem) => {
    const officialName = window.prompt(
      `Enter verified official name for ${qr.role_title_en} (leave blank to clear):`,
      qr.official_name || ''
    );
    if (officialName === null) return;
    const officialContact = window.prompt(
      `Enter verified official contact (leave blank to keep unconfigured):`,
      qr.official_contact || ''
    );
    if (officialContact === null) return;

    await apiRequest(`/qr/${qr.qr_slug}`, {
      method: 'PATCH',
      body: JSON.stringify({
        official_name: officialName,
        official_contact: officialContact,
      }),
    }, true);
    load();
  };

  return (
    <div className="space-y-8">
      {/* Leadership QR Codes */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-forest-950">
            Mirzaobod Leadership QR Tracking System
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {qrs.map((qr) => (
            <div key={qr.id} className="glass-panel rounded-2xl p-5 shadow-glass space-y-3 text-xs">
              <div className="font-bold text-sm text-forest-950">{qr.role_title_en}</div>
              <div className="text-slate-600">
                Official: <strong>{qr.official_name || 'Not assigned'}</strong>
              </div>
              <div className="text-slate-600">
                Contact: <strong>{qr.official_contact || 'Not configured'}</strong>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3 flex justify-center">
                <img
                  src={`/api/qr/${qr.qr_slug}/image`}
                  alt={qr.role_title_en}
                  className="h-44 w-44 object-contain"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-emerald-50 p-2">
                  <div className="text-base font-extrabold text-emerald-800">{qr.visits}</div>
                  <div className="text-[11px] text-emerald-700">Visits</div>
                </div>
                <div className="rounded-lg bg-azure-50 p-2">
                  <div className="text-base font-extrabold text-azure-800">{qr.inquiries}</div>
                  <div className="text-[11px] text-azure-700">Inquiries</div>
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  href={`/api/qr/${qr.qr_slug}/image`}
                  download={`${qr.qr_slug}.png`}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-forest-900 px-3 py-2 font-bold text-white hover:bg-forest-800"
                >
                  <Download className="h-3.5 w-3.5" /> Download PNG
                </a>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleEditOfficial(qr)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics Dashboard */}
      {analytics && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-azure-700" />
            <h2 className="text-lg font-bold text-forest-950">Investor & Platform Analytics</h2>
          </div>
          <p className="text-xs text-slate-500">{analytics.privacy_notice}</p>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-500">Total Tracked Page Visits</div>
              <div className="text-3xl font-extrabold text-forest-950 mt-1">
                {analytics.totals.page_visits}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-500">Leadership QR Scans</div>
              <div className="text-3xl font-extrabold text-emerald-700 mt-1">
                {analytics.totals.qr_scans}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-500">Submitted Inquiries</div>
              <div className="text-3xl font-extrabold text-azure-700 mt-1">
                {analytics.totals.inquiries}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-5">
              <h3 className="text-sm font-bold text-forest-950 mb-3">Visits by Language</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.visits_by_language}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="language" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
              <h3 className="text-sm font-bold text-forest-950 mb-3">Approval Queue Status</h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5">Module</th>
                    <th className="py-1.5">Draft</th>
                    <th className="py-1.5">Pending</th>
                    <th className="py-1.5">Approved</th>
                    <th className="py-1.5">Rejected</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.approval_queue.map((row) => (
                    <tr key={row.module} className="border-b border-slate-100">
                      <td className="py-2 font-semibold">{row.module}</td>
                      <td className="py-2">{row.draft}</td>
                      <td className="py-2 text-amber-700 font-bold">{row.pending_approval}</td>
                      <td className="py-2 text-emerald-700 font-bold">{row.approved}</td>
                      <td className="py-2 text-red-600">{row.rejected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
