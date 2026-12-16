import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Briefcase,
  Eye,
  Inbox,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../services/api';
import { useApp } from '../../context/AppContext';

interface DashboardData {
  visits: {
    total: number;
    daily: number;
    weekly: number;
    monthly: number;
    trends: Array<{ date: string; visits: number }>;
  };
  projects: {
    total: number;
    approved_public: number;
    pending_approval: number;
    most_viewed: Array<{
      id: string;
      title: string;
      sector: string;
      views: number;
      verification_status: string;
    }>;
  };
  inquiries: {
    total: number;
    new: number;
    pending: number;
    completed: number;
    rejected: number;
  };
  ai: {
    total_conversations: number;
    popular_questions: Array<{ question: string; count: number; language: string }>;
  };
}

export const AdminOverviewPanel: React.FC<{ startDate: string; endDate: string }> = ({
  startDate,
  endDate,
}) => {
  const { t } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (startDate) params.set('start_date', startDate);
    if (endDate) params.set('end_date', endDate);
    apiRequest<DashboardData>(`/admin/dashboard?${params.toString()}`, {}, true)
      .then(setData)
      .catch(() => setData(null));
  }, [startDate, endDate]);

  if (!data) {
    return <div className="text-sm text-slate-500 py-8">Loading Mirzaobod executive analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{t.kpiTotalVisits}</span>
            <Activity className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{data.visits.total}</div>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-800 dark:text-emerald-300 font-semibold">
              24h: {data.visits.daily}
            </span>
            <span className="rounded bg-slate-100 dark:bg-white/10 px-2 py-0.5 font-semibold">
              7d: {data.visits.weekly}
            </span>
            <span className="rounded bg-slate-100 dark:bg-white/10 px-2 py-0.5 font-semibold">
              30d: {data.visits.monthly}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{t.kpiTotalProjects}</span>
            <Briefcase className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{data.projects.total}</div>
          <div className="mt-2 flex gap-2 text-[11px]">
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-800 dark:text-emerald-300 font-semibold">
              Public: {data.projects.approved_public}
            </span>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-800 dark:text-amber-300 font-semibold">
              Pending: {data.projects.pending_approval}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{t.kpiTotalInquiries}</span>
            <Inbox className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{data.inquiries.total}</div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-800 dark:text-sky-300 font-semibold">
              New: {data.inquiries.new}
            </span>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-800 dark:text-amber-300 font-semibold">
              Pending: {data.inquiries.pending}
            </span>
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-800 dark:text-emerald-300 font-semibold">
              Done: {data.inquiries.completed}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#072219] to-[#0b1f3a] text-white p-5 shadow-sm border border-emerald-400/25">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
            <span>{t.kpiTotalAI}</span>
            <Bot className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-3xl font-extrabold">{data.ai.total_conversations}</div>
          <div className="mt-2 text-[11px] text-slate-300">
            UZ / EN / RU
          </div>
        </div>
      </div>

      {/* Visit Trend Chart */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Investor Visit Activity Trend</h3>
        </div>
        <div className="h-64 w-full">
          {data.visits.trends.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No visits recorded in the selected date range yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.visits.trends}>
                <defs>
                  <linearGradient id="visitFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="visits" stroke="#059669" fill="url(#visitFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom Split: Most Viewed Projects + Popular AI Questions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Eye className="h-4 w-4 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-900">Most Viewed Investment Projects</h3>
          </div>
          {data.projects.most_viewed.length === 0 ? (
            <p className="text-xs text-slate-500">No project view events recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.projects.most_viewed.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{p.title}</div>
                    <div className="text-slate-500">{p.sector} • {p.verification_status}</div>
                  </div>
                  <span className="rounded-lg bg-sky-100 px-2.5 py-1 font-extrabold text-sky-900">
                    {p.views} views
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Bot className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Most Popular AI Questions</h3>
          </div>
          {data.ai.popular_questions.length === 0 ? (
            <p className="text-xs text-slate-500">No AI consultations logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.ai.popular_questions.map((q, idx) => (
                <div
                  key={`${q.question}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div className="truncate font-medium text-slate-800">{q.question}</div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="uppercase rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold">
                      {q.language}
                    </span>
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 font-extrabold text-emerald-900">
                      {q.count}x
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
