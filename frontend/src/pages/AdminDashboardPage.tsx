import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  Globe2,
  Grid,
  Inbox,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  QrCode,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { AdminOverviewPanel } from '../components/admin/AdminOverviewPanel';
import {
  AIAnalyticsSection,
  GeographyLanguageSection,
  ProjectViewsSection,
  QRAnalyticsSection,
} from '../components/admin/AdminAnalyticsPanels';
import { AdminCRMPanel } from '../components/admin/AdminCRMPanel';
import { AdminDataManagementPanel } from '../components/admin/AdminDataManagementPanel';
import { AdminSectorsPanel } from '../components/admin/AdminSectorsPanel';
import { AdminProStatsPanel } from '../components/admin/AdminProStatsPanel';
import {
  ApprovalQueuePanel,
  ReportsCenterPanel,
  UsersAndAuditPanel,
} from '../components/admin/AdminGovernanceAndReportsPanel';

type AdminSection =
  | 'overview'
  | 'qr'
  | 'project-views'
  | 'geo-lang'
  | 'ai-analytics'
  | 'crm'
  | 'sectors'
  | 'pro-stats'
  | 'projects'
  | 'land-buildings'
  | 'resources-demand-finance'
  | 'approvals'
  | 'reports'
  | 'users'
  | 'audit';

export const AdminDashboardPage: React.FC = () => {
  const { user, authLoading, login, logout, t } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [section, setSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pendingCounts, setPendingCounts] = useState({ pending_approval_count: 0, new_inquiries_count: 0 });

  const refreshQueue = () => {
    if (!user) return;
    apiRequest<{ pending_approval_count: number; new_inquiries_count: number }>('/manage/pending-queue', {}, true)
      .then((res) => setPendingCounts({ pending_approval_count: res.pending_approval_count, new_inquiries_count: res.new_inquiries_count }))
      .catch(() => undefined);
  };

  useEffect(() => {
    refreshQueue();
  }, [user, section]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Auth error');
    } finally {
      setLoggingIn(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-md py-20 text-center text-sm text-slate-500 dark:text-slate-400">
        {t.loadingText}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <form onSubmit={handleLogin} className="glass-panel rounded-3xl p-8 shadow-premium space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#072219] to-[#0b1f3a] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-forest-950 dark:text-white">{t.loginTitle}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.loginSub}</p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-400/30 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">{t.emailLabel}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@mirzaobod-invest.uz"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t.passwordLabel}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full rounded-xl bg-gradient-to-r from-[#072219] to-[#0b1f3a] dark:from-emerald-500 dark:to-azure-500 dark:text-forest-950 px-5 py-3 text-sm font-bold text-white hover:opacity-95 transition"
          >
            {loggingIn ? t.signingIn : t.loginBtn}
          </button>
        </form>
      </div>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: React.FC<{ className?: string }>; adminOnly?: boolean }> = [
    { id: 'overview', label: t.tabOverview, icon: LayoutDashboard },
    { id: 'qr', label: t.tabQR, icon: QrCode },
    { id: 'project-views', label: t.tabProjectViews, icon: Eye },
    { id: 'geo-lang', label: t.tabGeoLang, icon: Globe2 },
    { id: 'ai-analytics', label: t.tabAIAnalytics, icon: Bot },
    { id: 'crm', label: t.tabCRM, icon: Inbox },
    { id: 'sectors', label: t.tabSectors, icon: Grid },
    { id: 'pro-stats', label: t.tabTimeSeries, icon: BarChart3 },
    { id: 'projects', label: t.tabProjects, icon: Briefcase },
    { id: 'land-buildings', label: t.tabLandBuildings, icon: Building2 },
    { id: 'resources-demand-finance', label: t.tabResourcesFinance, icon: Layers },
    { id: 'approvals', label: t.tabApprovals, icon: CheckCircle2 },
    { id: 'reports', label: t.tabReports, icon: Download },
    { id: 'users', label: t.tabUsers, icon: Users, adminOnly: true },
    { id: 'audit', label: t.tabAudit, icon: Shield, adminOnly: true },
  ];

  const visibleNav = navItems.filter((n) => !n.adminOnly || user.role === 'admin');
  const totalNotifs = pendingCounts.pending_approval_count + pendingCounts.new_inquiries_count;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-100 dark:bg-[#030814] flex">
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 bg-gradient-to-b from-[#04140f] via-[#072219] to-[#0b1f3a] text-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between px-2 pt-2">
            <div>
              <div className="text-xs font-extrabold tracking-wider text-emerald-400 uppercase">
                {t.adminConsoleTitle}
              </div>
              <div className="text-[11px] text-slate-400">
                {user.role === 'admin' ? t.adminRoleAdmin : t.adminRoleEmployee}
              </div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition text-left ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="text-[11px] text-slate-300 truncate font-semibold">{user.full_name}</div>
          <div className="text-[10px] text-emerald-400 uppercase font-bold">
            {user.role === 'admin' ? t.adminRoleAdmin : t.adminRoleEmployee}
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            <LogOut className="h-3.5 w-3.5" /> {t.signOut}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-white dark:bg-navy-950 border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 dark:border-white/15 p-2"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                {visibleNav.find((n) => n.id === section)?.label}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-navy-900 px-2.5 py-1 text-xs">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent text-xs focus:outline-none" />
              <span className="text-slate-400">–</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent text-xs focus:outline-none" />
              {(startDate || endDate) && (
                <button type="button" onClick={() => { setStartDate(''); setEndDate(''); }} className="text-[10px] font-bold text-slate-500">
                  {t.clearBtn}
                </button>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 p-2"
                aria-label={t.notificationsTitle}
              >
                <Bell className="h-4 w-4" />
                {totalNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {totalNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/15 p-4 shadow-xl z-50 text-xs space-y-2.5">
                  <div className="font-bold">{t.notificationsTitle}</div>
                  <button
                    type="button"
                    onClick={() => { setSection('approvals'); setNotifOpen(false); }}
                    className="w-full text-left rounded-xl bg-amber-500/15 p-2.5 text-amber-900 dark:text-amber-300"
                  >
                    <strong>{pendingCounts.pending_approval_count}</strong> {t.pendingApprovalsNotif}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSection('crm'); setNotifOpen(false); }}
                    className="w-full text-left rounded-xl bg-sky-500/15 p-2.5 text-sky-900 dark:text-sky-300"
                  >
                    <strong>{pendingCounts.new_inquiries_count}</strong> {t.newInquiriesNotif}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 flex-1 overflow-y-auto">
          {section === 'overview' && <AdminOverviewPanel startDate={startDate} endDate={endDate} />}
          {section === 'qr' && <QRAnalyticsSection user={user} startDate={startDate} endDate={endDate} />}
          {section === 'project-views' && <ProjectViewsSection startDate={startDate} endDate={endDate} />}
          {section === 'geo-lang' && <GeographyLanguageSection startDate={startDate} endDate={endDate} />}
          {section === 'ai-analytics' && <AIAnalyticsSection startDate={startDate} endDate={endDate} />}
          {section === 'crm' && <AdminCRMPanel user={user} startDate={startDate} endDate={endDate} />}
          {section === 'sectors' && <AdminSectorsPanel user={user} />}
          {section === 'pro-stats' && <AdminProStatsPanel user={user} />}
          {section === 'projects' && (
            <AdminDataManagementPanel
              user={user}
              allowedEntities={['opportunities', 'successful-projects']}
              panelTitle={t.tabProjects}
              showIndicators
            />
          )}
          {section === 'land-buildings' && (
            <AdminDataManagementPanel
              user={user}
              allowedEntities={['land-plots', 'buildings']}
              panelTitle={t.tabLandBuildings}
            />
          )}
          {section === 'resources-demand-finance' && (
            <AdminDataManagementPanel
              user={user}
              allowedEntities={['resources', 'local-demand', 'incentives']}
              panelTitle={t.tabResourcesFinance}
            />
          )}
          {section === 'approvals' && <ApprovalQueuePanel user={user} onActionComplete={refreshQueue} />}
          {section === 'reports' && <ReportsCenterPanel startDate={startDate} endDate={endDate} />}
          {section === 'users' && user.role === 'admin' && <UsersAndAuditPanel user={user} mode="users" />}
          {section === 'audit' && user.role === 'admin' && <UsersAndAuditPanel user={user} mode="audit" />}
        </div>
      </div>
    </div>
  );
};
