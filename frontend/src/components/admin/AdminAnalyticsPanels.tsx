import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Download,
  Edit3,
  Eye,
  Globe2,
  QrCode,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest, downloadAuthFile } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { User } from '../../types';

function ExportButtons({
  reportType,
  startDate,
  endDate,
}: {
  reportType: string;
  startDate: string;
  endDate: string;
}) {
  const { language, t } = useApp();
  const buildUrl = (fmt: 'pdf' | 'xlsx') => {
    const p = new URLSearchParams({ report_type: reportType, format: fmt, language });
    if (startDate) p.set('start_date', startDate);
    if (endDate) p.set('end_date', endDate);
    return `/admin/reports/export?${p.toString()}`;
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => downloadAuthFile(buildUrl('pdf'), `mirzaobod_${reportType}_${language}.pdf`)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs font-bold hover:bg-slate-50 dark:hover:bg-navy-800"
      >
        <Download className="h-3.5 w-3.5 text-rose-500" /> {t.exportPDF}
      </button>
      <button
        type="button"
        onClick={() => downloadAuthFile(buildUrl('xlsx'), `mirzaobod_${reportType}_${language}.xlsx`)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs font-bold hover:bg-slate-50 dark:hover:bg-navy-800"
      >
        <Download className="h-3.5 w-3.5 text-emerald-600" /> {t.exportExcel}
      </button>
    </div>
  );
}

/* 1. QR ANALYTICS */
export const QRAnalyticsSection: React.FC<{ user: User; startDate: string; endDate: string }> = ({
  user,
  startDate,
  endDate,
}) => {
  const { language, t } = useApp();
  const [staff, setStaff] = useState<User[]>([]);
  const [data, setData] = useState<{
    qrs: Array<{
      id: string;
      role_title_uz: string;
      role_title_en: string;
      role_title_ru: string;
      official_name?: string | null;
      official_contact?: string | null;
      responsible_employee_id?: string | null;
      qr_slug: string;
      total_visits: number;
      unique_measurable_visits: number;
      inquiries_count: number;
      language_breakdown: Record<string, number>;
      country_breakdown: Record<string, number>;
    }>;
    performance_over_time: Array<Record<string, unknown>>;
    data_integrity_note: string;
  } | null>(null);

  const load = () => {
    const p = new URLSearchParams();
    if (startDate) p.set('start_date', startDate);
    if (endDate) p.set('end_date', endDate);
    apiRequest<typeof data>(`/admin/qr-analytics?${p.toString()}`, {}, true)
      .then(setData)
      .catch(() => setData(null));
    if (user.role === 'admin') {
      apiRequest<User[]>('/auth/staff-directory', {}, true).then(setStaff).catch(() => undefined);
    }
  };

  useEffect(() => {
    load();
  }, [startDate, endDate]);

  const handleEditOfficial = async (slug: string, name?: string | null, contact?: string | null, title?: string) => {
    const officialName = window.prompt(`Verified official name for ${title}:`, name || '');
    if (officialName === null) return;
    const officialContact = window.prompt(`Verified official contact (optional):`, contact || '');
    if (officialContact === null) return;
    await apiRequest(`/qr/${slug}`, {
      method: 'PATCH',
      body: JSON.stringify({ official_name: officialName, official_contact: officialContact }),
    }, true);
    load();
  };

  if (!data) return <div className="text-sm text-slate-500">Loading QR analytics...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-emerald-700" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Leadership QR Code Analytics</h2>
            <p className="text-xs text-slate-500">{data.data_integrity_note}</p>
          </div>
        </div>
        <ExportButtons reportType="qr_statistics" startDate={startDate} endDate={endDate} />
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {data.qrs.map((qr) => (
          <div key={qr.id} className="rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-white/10 p-5 shadow-sm space-y-3 text-xs">
            <div className="font-bold text-sm text-slate-900 dark:text-white">
              {(qr[`role_title_${language}` as keyof typeof qr] as string) || qr.role_title_uz}
            </div>
            <div className="text-slate-600 dark:text-slate-300">
              {qr.official_name || t.notEntered} • {qr.official_contact || t.notEntered}
            </div>
            {user.role === 'admin' && staff.length > 0 && (
              <select
                value={qr.responsible_employee_id || ''}
                onChange={async (e) => {
                  await apiRequest(`/qr/${qr.qr_slug}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ responsible_employee_id: e.target.value }),
                  }, true);
                  load();
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-950 px-2.5 py-1.5 text-[11px]"
              >
                <option value="">Auto-assign QR inquiries...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name} ({s.role})</option>
                ))}
              </select>
            )}
            <div className="flex justify-center rounded-xl border border-slate-200 p-2 bg-slate-50">
              <img src={`/api/qr/${qr.qr_slug}/image`} alt={qr.qr_slug} className="h-36 w-36 object-contain" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-emerald-50 p-2">
                <div className="text-base font-extrabold text-emerald-800">{qr.total_visits}</div>
                <div className="text-[10px] text-emerald-700">Visits</div>
              </div>
              <div className="rounded-lg bg-sky-50 p-2">
                <div className="text-base font-extrabold text-sky-800">{qr.unique_measurable_visits}</div>
                <div className="text-[10px] text-sky-700">Unique</div>
              </div>
              <div className="rounded-lg bg-indigo-50 p-2">
                <div className="text-base font-extrabold text-indigo-800">{qr.inquiries_count}</div>
                <div className="text-[10px] text-indigo-700">Inquiries</div>
              </div>
            </div>
            <div className="space-y-1 text-[11px] text-slate-600">
              <div><strong>Languages:</strong> {Object.keys(qr.language_breakdown).length ? JSON.stringify(qr.language_breakdown) : 'None yet'}</div>
              <div><strong>Countries:</strong> {Object.keys(qr.country_breakdown).length ? JSON.stringify(qr.country_breakdown) : 'None yet'}</div>
            </div>
            <div className="flex gap-2">
              <a
                href={`/api/qr/${qr.qr_slug}/image`}
                download={`${qr.qr_slug}.png`}
                className="flex-1 text-center rounded-xl bg-[#072219] px-3 py-2 font-bold text-white hover:bg-[#0c3629]"
              >
                Download PNG
              </a>
              {user.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => handleEditOfficial(qr.qr_slug, qr.official_name, qr.official_contact, qr.role_title_en)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">QR Performance Over Time</h3>
        <div className="h-60">
          {data.performance_over_time.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No QR scans recorded in selected date window.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.performance_over_time}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="mirzaobod-governor" stroke="#059669" strokeWidth={2} />
                <Line type="monotone" dataKey="mirzaobod-first-deputy" stroke="#0284c7" strokeWidth={2} />
                <Line type="monotone" dataKey="mirzaobod-investment-deputy" stroke="#4f46e5" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

/* 2. PROJECT VIEWS ANALYTICS */
export const ProjectViewsSection: React.FC<{ startDate: string; endDate: string }> = ({
  startDate,
  endDate,
}) => {
  const [sector, setSector] = useState('');
  const [data, setData] = useState<{
    projects: Array<{
      id: string;
      title: string;
      sector: string;
      approval_status: string;
      views: number;
      unique_viewers: number;
      inquiries: number;
      engagement_rate_pct: number;
    }>;
    view_trends: Array<{ date: string; views: number }>;
  } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (startDate) p.set('start_date', startDate);
    if (endDate) p.set('end_date', endDate);
    if (sector) p.set('sector', sector);
    apiRequest<typeof data>(`/admin/project-views?${p.toString()}`, {}, true)
      .then(setData)
      .catch(() => setData(null));
  }, [startDate, endDate, sector]);

  if (!data) return <div className="text-sm text-slate-500">Loading project view metrics...</div>;

  const sectors = Array.from(new Set(data.projects.map((p) => p.sector)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-sky-600" />
          <h2 className="text-lg font-bold text-slate-900">Most Viewed Investment Projects</h2>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="">All Sectors</option>
            {sectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <ExportButtons reportType="most_viewed_projects" startDate={startDate} endDate={endDate} />
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">Project Title</th>
              <th className="py-2 pr-3">Sector</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Views</th>
              <th className="py-2 pr-3">Unique Viewers</th>
              <th className="py-2 pr-3">Inquiries</th>
              <th className="py-2">Engagement</th>
            </tr>
          </thead>
          <tbody>
            {data.projects.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-400">No projects found.</td>
              </tr>
            ) : (
              data.projects.map((p) => (
                <tr key={p.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3 font-bold text-slate-900">{p.title}</td>
                  <td className="py-2.5 pr-3">{p.sector}</td>
                  <td className="py-2.5 pr-3">{p.approval_status}</td>
                  <td className="py-2.5 pr-3 font-extrabold text-sky-700">{p.views}</td>
                  <td className="py-2.5 pr-3">{p.unique_viewers}</td>
                  <td className="py-2.5 pr-3">{p.inquiries}</td>
                  <td className="py-2.5 font-semibold">{p.engagement_rate_pct}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Project View Trends</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.view_trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="views" fill="#0284c7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/* 3. GEOGRAPHY & LANGUAGE ANALYTICS */
export const GeographyLanguageSection: React.FC<{ startDate: string; endDate: string }> = ({
  startDate,
  endDate,
}) => {
  const [data, setData] = useState<{
    total_visits: number;
    known_country_visits: number;
    unknown_country_visits: number;
    by_country: Array<{ country: string; visits: number }>;
    by_language: Array<{ language: string; visits: number }>;
    by_traffic_source: Array<{ source: string; visits: number }>;
    inquiry_countries: Array<{ country: string; inquiries: number }>;
    transparency_note: string;
  } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (startDate) p.set('start_date', startDate);
    if (endDate) p.set('end_date', endDate);
    apiRequest<typeof data>(`/admin/geography-language?${p.toString()}`, {}, true)
      .then(setData)
      .catch(() => setData(null));
  }, [startDate, endDate]);

  if (!data) return <div className="text-sm text-slate-500">Loading geography & language stats...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-emerald-700" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Investor Geography & Language</h2>
            <p className="text-xs text-slate-500">{data.transparency_note}</p>
          </div>
        </div>
        <ExportButtons reportType="country_language" startDate={startDate} endDate={endDate} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Total Visits</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{data.total_visits}</div>
        </div>
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5">
          <div className="text-xs text-emerald-800 font-semibold">Verified Country Visits</div>
          <div className="text-2xl font-extrabold text-emerald-900 mt-1">{data.known_country_visits}</div>
        </div>
        <div className="rounded-2xl bg-slate-100 border border-slate-200 p-5">
          <div className="text-xs text-slate-600 font-semibold">Unknown / Not Collected</div>
          <div className="text-2xl font-extrabold text-slate-800 mt-1">{data.unknown_country_visits}</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Visits by Language (UZ / RU / EN / ZH)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_language}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="language" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="visits" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Traffic Sources</h3>
            <div className="flex flex-wrap gap-2">
              {data.by_traffic_source.map((s) => (
                <span key={s.source} className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-bold text-sky-900">
                  {s.source}: {s.visits}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Countries (Visit Headers + Inquiry Forms)</h3>
            <div className="space-y-1.5 text-xs">
              {data.by_country.map((c) => (
                <div key={c.country} className="flex justify-between border-b border-slate-100 py-1">
                  <span>{c.country}</span>
                  <strong>{c.visits} visits</strong>
                </div>
              ))}
              {data.inquiry_countries.map((ic) => (
                <div key={`inq-${ic.country}`} className="flex justify-between border-b border-slate-100 py-1 text-emerald-800">
                  <span>Inquiry Form: {ic.country}</span>
                  <strong>{ic.inquiries} inquiries</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 4. AI QUESTION ANALYTICS */
export const AIAnalyticsSection: React.FC<{ startDate: string; endDate: string }> = ({
  startDate,
  endDate,
}) => {
  const [data, setData] = useState<{
    total_conversations: number;
    verified_answered_count: number;
    unanswered_or_gap_count: number;
    top_questions: Array<{ question: string; count: number; language: string; has_verified_answer: boolean }>;
    popular_sectors: Array<{ sector: string; count: number }>;
    requested_resources: Array<{ resource: string; count: number }>;
    questions_without_verified_answers: Array<{ question: string; count: number }>;
    trends: Array<{ date: string; conversations: number }>;
    privacy_note: string;
  } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (startDate) p.set('start_date', startDate);
    if (endDate) p.set('end_date', endDate);
    apiRequest<typeof data>(`/admin/ai-analytics?${p.toString()}`, {}, true)
      .then(setData)
      .catch(() => setData(null));
  }, [startDate, endDate]);

  if (!data) return <div className="text-sm text-slate-500">Loading AI analytics...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-emerald-700" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">AI Question & Demand Analytics</h2>
            <p className="text-xs text-slate-500">{data.privacy_note}</p>
          </div>
        </div>
        <ExportButtons reportType="ai_question_analytics" startDate={startDate} endDate={endDate} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Total AI Conversations</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{data.total_conversations}</div>
        </div>
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5">
          <div className="text-xs text-emerald-800 font-semibold">With Verified DB Matches</div>
          <div className="text-2xl font-extrabold text-emerald-900 mt-1">{data.verified_answered_count}</div>
        </div>
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5">
          <div className="text-xs text-amber-800 font-semibold">Without Verified Answers (Gaps)</div>
          <div className="text-2xl font-extrabold text-amber-900 mt-1">{data.unanswered_or_gap_count}</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Most Frequently Asked Questions</h3>
          <div className="space-y-2 text-xs">
            {data.top_questions.length === 0 ? (
              <p className="text-slate-400">No AI questions logged yet.</p>
            ) : (
              data.top_questions.map((q, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5">
                  <span className="truncate font-medium">{q.question}</span>
                  <span className="shrink-0 font-bold text-emerald-800">{q.count}x ({q.language})</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Questions Without Verified Answers
            </h3>
            <div className="space-y-1.5 text-xs">
              {data.questions_without_verified_answers.length === 0 ? (
                <p className="text-slate-400">None logged in period.</p>
              ) : (
                data.questions_without_verified_answers.map((u, idx) => (
                  <div key={idx} className="flex justify-between rounded-lg bg-amber-50 px-3 py-1.5 text-amber-900">
                    <span className="truncate">{u.question}</span>
                    <strong>{u.count}x</strong>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Popular Sectors & Requested Resources</h3>
            <div className="flex flex-wrap gap-2 text-xs">
              {data.popular_sectors.map((s) => (
                <span key={s.sector} className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
                  Sector: {s.sector} ({s.count})
                </span>
              ))}
              {data.requested_resources.map((r) => (
                <span key={r.resource} className="rounded-lg bg-sky-50 px-2.5 py-1 font-semibold text-sky-800">
                  Resource: {r.resource} ({r.count})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">AI Consultation Trends</h3>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="conversations" stroke="#059669" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
