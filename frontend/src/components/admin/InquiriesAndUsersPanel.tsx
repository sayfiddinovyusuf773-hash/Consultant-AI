import React, { useEffect, useState } from 'react';
import { Shield, Users, Inbox } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { InvestorInquiry, User } from '../../types';

interface AuditRow {
  id: string;
  user_email: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  created_at: string;
}

export const InquiriesAndUsersPanel: React.FC<{ user: User; mode: 'inquiries' | 'users' | 'audit' }> = ({
  user,
  mode,
}) => {
  const [inquiries, setInquiries] = useState<InvestorInquiry[]>([]);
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
    if (mode === 'inquiries') {
      apiRequest<InvestorInquiry[]>('/inquiries', {}, true).then(setInquiries).catch((e) => setError(e.message));
      if (user.role === 'admin') {
        apiRequest<User[]>('/auth/staff-directory', {}, true).then(setUsers).catch(() => undefined);
      }
    } else if (mode === 'users' && user.role === 'admin') {
      apiRequest<User[]>('/auth/users', {}, true).then(setUsers).catch((e) => setError(e.message));
    } else if (mode === 'audit' && user.role === 'admin') {
      apiRequest<AuditRow[]>('/audit-logs', {}, true).then(setAudits).catch((e) => setError(e.message));
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const updateInquiry = async (id: string, patch: Record<string, unknown>) => {
    await apiRequest(`/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }, true);
    load();
  };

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

  const toggleUserActive = async (u: User) => {
    await apiRequest(`/auth/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !u.is_active }),
    }, true);
    load();
  };

  if (mode === 'inquiries') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Inbox className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-forest-950">Investor Inquiries</h2>
        </div>
        {error && <div className="text-xs text-red-600">{error}</div>}
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-xs text-slate-500">No investor inquiries yet.</div>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className="glass-panel rounded-2xl p-5 shadow-glass text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-forest-950 text-sm">{inq.reference_code}</span>{' '}
                    • <strong>{inq.investor_name}</strong> ({inq.email})
                    {inq.qr_source_slug && (
                      <span className="ml-2 rounded bg-emerald-50 px-2 py-0.5 text-emerald-800 font-semibold">
                        QR: {inq.qr_source_slug}
                      </span>
                    )}
                  </div>
                  <select
                    value={inq.status}
                    onChange={(e) => updateInquiry(inq.id, { status: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold"
                  >
                    <option value="new">new</option>
                    <option value="assigned">assigned</option>
                    <option value="in_review">in_review</option>
                    <option value="responded">responded</option>
                    <option value="closed">closed</option>
                  </select>
                </div>
                <p className="text-slate-700">{inq.message}</p>
                {user.role === 'admin' && users.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-slate-500">Assign Employee:</span>
                    <select
                      value={inq.assigned_to_id || ''}
                      onChange={(e) => updateInquiry(inq.id, { assigned_to_id: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1"
                    >
                      <option value="">Unassigned</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (mode === 'users') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-azure-700" />
          <h2 className="text-lg font-bold text-forest-950">User & Employee Permissions</h2>
        </div>
        {error && <div className="text-xs text-red-600">{error}</div>}
        <form onSubmit={createUser} className="glass-panel rounded-2xl p-5 grid sm:grid-cols-5 gap-3 text-xs">
          <input required type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email *" className="rounded-lg border border-slate-200 px-3 py-2" />
          <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full Name *" className="rounded-lg border border-slate-200 px-3 py-2" />
          <input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="Department" className="rounded-lg border border-slate-200 px-3 py-2" />
          <select value={newRole} onChange={(e) => setNewRole(e.target.value as 'employee' | 'admin')} className="rounded-lg border border-slate-200 px-3 py-2">
            <option value="employee">employee</option>
            <option value="admin">admin</option>
          </select>
          <div className="flex gap-2">
            <input required type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Password (8+)" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            <button type="submit" className="rounded-lg bg-forest-900 px-3 py-2 font-bold text-white">Add</button>
          </div>
        </form>

        <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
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
                  <td className="py-2 uppercase font-bold">{u.role}</td>
                  <td className="py-2">{u.is_active ? 'Active' : 'Disabled'}</td>
                  <td className="py-2">
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => toggleUserActive(u)}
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
        <Shield className="h-5 w-5 text-forest-800" />
        <h2 className="text-lg font-bold text-forest-950">Security Audit Logs</h2>
      </div>
      <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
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
