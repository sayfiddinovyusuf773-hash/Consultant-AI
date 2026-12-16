import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Download, FileSpreadsheet, FileText, Shield, Users, X } from 'lucide-react';
import { apiRequest, downloadAuthFile } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { User } from '../../types';

interface PendingItem {
  entity_type: string;
  id: string;
  title: string;
  verification_status: string;
  updated_at: string;
}

interface AuditRow {
  id: string;
  user_email: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  created_at: string;
}

export const ApprovalQueuePanel: React.FC<{ user: User; onActionComplete?: () => void }> = ({
  user,
  onActionComplete,
}) => {
  const [items, setItems] = useState<PendingItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<{ pending_approvals: PendingItem[] }>('/manage/pending-queue', {}, true)
      .then((res) => setItems(res.pending_approvals))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (item: PendingItem, action: 'approve' | 'reject') => {
    const reason =
      action === 'reject'
        ? window.prompt('Rejection reason:', 'Requires official verification source') || undefined
        : undefined;
    await apiRequest(`/manage/${item.entity_type}/${item.id}/workflow`, {
      method: 'POST',
      body: JSON.stringify({ action, rejection_reason: reason }),
    }, true);
    load();
    if (onActionComplete) onActionComplete();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-emerald-700" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">Content Approval Queue</h2>
          <p className="text-xs text-slate-500">
            Employee submissions remain hidden from public pages until approved by an Administrator.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-xs text-slate-500">Checking pending submissions...</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
          All employee submissions have been reviewed. No items pending approval.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={`${item.entity_type}-${item.id}`}
              className="rounded-2xl bg-white border border-amber-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-800 uppercase">
                  {item.entity_type}
                </span>
                <div className="mt-1 font-bold text-sm text-slate-900">{item.title}</div>
                <div className="text-slate-500">
                  Verification: {item.verification_status} • Submitted {new Date(item.updated_at).toLocaleString()}
                </div>
              </div>
              {user.role === 'admin' ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => decide(item, 'approve')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" /> Approve & Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(item, 'reject')}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-3.5 py-2 font-bold text-amber-900 hover:bg-amber-200"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              ) : (
                <span className="text-amber-700 font-semibold">Awaiting Administrator Review</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const UsersAndAuditPanel: React.FC<{ user: User; mode: 'users' | 'audit' }> = ({ user, mode }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newRole, setNewRole] = useState<'employee' | 'admin'>('employee');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    if (mode === 'users') {
      apiRequest<User[]>('/auth/users', {}, true).then(setUsers).catch((e) => setError(e.message));
    } else {
      apiRequest<AuditRow[]>('/audit-logs', {}, true).then(setAudits).catch((e) => setError(e.message));
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/auth/users', {
        method: 'POST',
        body: JSON.stringify({
          email: newEmail,
          full_name: newName,
          department: newDept || null,
          role: newRole,
          password: newPassword,
        }),
      }, true);
      setNewEmail('');
      setNewName('');
      setNewDept('');
      setNewPassword('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user');
    }
  };

  if (mode === 'users') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-sky-700" />
          <h2 className="text-lg font-bold text-slate-900">User & Permission Management</h2>
        </div>
        {error && <div className="text-xs text-red-600">{error}</div>}
        <form onSubmit={createUser} className="rounded-2xl bg-white border border-slate-200 p-5 grid sm:grid-cols-5 gap-3 text-xs shadow-sm">
          <input required type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email *" className="rounded-lg border border-slate-200 px-3 py-2" />
          <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full Name *" className="rounded-lg border border-slate-200 px-3 py-2" />
          <input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="Department" className="rounded-lg border border-slate-200 px-3 py-2" />
          <select value={newRole} onChange={(e) => setNewRole(e.target.value as 'employee' | 'admin')} className="rounded-lg border border-slate-200 px-3 py-2">
            <option value="employee">employee</option>
            <option value="admin">admin</option>
          </select>
          <div className="flex gap-2">
            <input required type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Password (8+)" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            <button type="submit" className="rounded-lg bg-[#072219] px-3 py-2 font-bold text-white">Add</button>
          </div>
        </form>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2">Department</th>
                <th className="py-2">Role</th>
                <th className="py-2">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-100">
                  <td className="py-2 font-semibold">{u.full_name}</td>
                  <td className="py-2">{u.email}</td>
                  <td className="py-2">{u.department || '-'}</td>
                  <td className="py-2 uppercase font-bold">{u.role}</td>
                  <td className="py-2">{u.is_active ? 'Active' : 'Disabled'}</td>
                  <td className="py-2">
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/auth/users/${u.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ is_active: !u.is_active }),
                          }, true);
                          load();
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50"
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-slate-800" />
        <h2 className="text-lg font-bold text-slate-900">Security Audit Logs</h2>
      </div>
      <div className="rounded-2xl bg-white border border-slate-200 p-5 overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2">Timestamp</th>
              <th className="py-2">Actor</th>
              <th className="py-2">Role</th>
              <th className="py-2">Action</th>
              <th className="py-2">Entity</th>
            </tr>
          </thead>
          <tbody>
            {audits.map((a) => (
              <tr key={a.id} className="border-b border-slate-100">
                <td className="py-2">{new Date(a.created_at).toLocaleString()}</td>
                <td className="py-2">{a.user_email}</td>
                <td className="py-2 uppercase">{a.user_role}</td>
                <td className="py-2 font-semibold">{a.action}</td>
                <td className="py-2">{a.entity_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const REPORT_CATALOG = [
  { type: 'qr_statistics', title: 'QR Statistics Report', desc: 'Governor, First Deputy & Investment Deputy scans, languages, countries, and inquiries.' },
  { type: 'investor_visits', title: 'Investor Visits Report', desc: 'Detailed platform visit log with traffic sources, language, and verified country flags.' },
  { type: 'investment_projects', title: 'Investment Projects Report', desc: 'Complete catalog of Mirzaobod projects with CapEx, verification, and approval status.' },
  { type: 'most_viewed_projects', title: 'Most Viewed Projects Report', desc: 'Project popularity ranking, unique viewers, and inquiry engagement rates.' },
  { type: 'investor_inquiries', title: 'Investor Inquiries CRM Report', desc: 'All submitted inquiries, companies, countries, amounts, QR sources, and CRM statuses.' },
  { type: 'ai_question_analytics', title: 'AI Question Analytics Report', desc: 'Most frequently asked questions, sectors, and unanswered gap queries.' },
  { type: 'country_language', title: 'Country & Language Statistics Report', desc: 'Aggregated distribution by country (collected vs unknown), language, and traffic source.' },
];

export const ReportsCenterPanel: React.FC<{ startDate: string; endDate: string }> = ({
  startDate,
  endDate,
}) => {
  const { language, t } = useApp();
  const download = (reportType: string, fmt: 'pdf' | 'xlsx') => {
    const p = new URLSearchParams({ report_type: reportType, format: fmt, language });
    if (startDate) p.set('start_date', startDate);
    if (endDate) p.set('end_date', endDate);
    return downloadAuthFile(`/admin/reports/export?${p.toString()}`, `mirzaobod_${reportType}_${language}.${fmt}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Download className="h-5 w-5 text-emerald-700" />
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.tabReports}</h2>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {REPORT_CATALOG.map((rep) => (
          <div key={rep.type} className="rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 p-5 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{rep.title}</h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rep.desc}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => download(rep.type, 'pdf')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b1f3a] px-3 py-2 text-xs font-bold text-white hover:bg-[#13325c]"
              >
                <FileText className="h-3.5 w-3.5" /> {t.exportPDF}
              </button>
              <button
                type="button"
                onClick={() => download(rep.type, 'xlsx')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> {t.exportExcel}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
