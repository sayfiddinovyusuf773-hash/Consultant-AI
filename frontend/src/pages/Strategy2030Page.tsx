import React, { useEffect, useState } from 'react';
import { Target } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { Strategy2030Target } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';
import { EmptyVerifiedState } from '../components/EmptyVerifiedState';

export const Strategy2030Page: React.FC = () => {
  const { language, t } = useApp();
  const [targets, setTargets] = useState<Strategy2030Target[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ targets: Strategy2030Target[] }>('/public/strategy-2030')
      .then((res) => setTargets(res.targets || []))
      .catch(() => setTargets([]))
      .finally(() => setLoading(false));
  }, []);

  const chartData = targets.map((tg) => ({
    name: pickLocalized(tg as unknown as Record<string, unknown>, 'target_name', language),
    baseline: tg.baseline_value ?? 0,
    current: tg.current_value ?? 0,
    target2030: tg.target_value ?? 0,
  }));

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-[#060d1f] via-[#072219] to-[#0b1f3a] text-white p-7 sm:p-8 shadow-premium border border-cyan-400/20">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
          <Target className="h-4 w-4" />
          {t.brandTag}
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">{t.stratTitle}</h1>
        <p className="mt-1 text-sm text-slate-300">{t.stratSub}</p>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">{t.loadingText}</div>
      ) : targets.length === 0 ? (
        <EmptyVerifiedState moduleLabel={t.stratTitle} />
      ) : (
        <>
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-extrabold">{t.stratTitle}</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="baseline" name={t.stratBaseline} fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="current" name={t.stratCurrent} fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="target2030" name={t.stratTarget2030} fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {targets.map((tg) => {
              const pct =
                tg.target_value && tg.current_value !== null && tg.current_value !== undefined
                  ? Math.min(100, Math.max(0, Math.round((tg.current_value / tg.target_value) * 100)))
                  : 0;
              return (
                <div key={tg.id} className="glass-panel rounded-2xl p-6 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-700 dark:text-cyan-300">
                      {pickLocalized(tg as unknown as Record<string, unknown>, 'pillar', language)}
                    </span>
                    <VerificationBadge status={tg.verification_status} />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                    {pickLocalized(tg as unknown as Record<string, unknown>, 'target_name', language)}
                  </h3>
                  <div className="grid grid-cols-3 gap-2 text-center pt-2">
                    <div className="rounded-xl bg-slate-100 dark:bg-white/5 p-2">
                      <div className="text-[10px] text-slate-500">{t.stratBaseline}</div>
                      <div className="font-bold">{tg.baseline_value ?? '-'} {tg.unit}</div>
                    </div>
                    <div className="rounded-xl bg-cyan-500/15 p-2">
                      <div className="text-[10px] text-cyan-700 dark:text-cyan-300">{t.stratCurrent}</div>
                      <div className="font-bold">{tg.current_value ?? '-'} {tg.unit}</div>
                    </div>
                    <div className="rounded-xl bg-emerald-500/15 p-2">
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-300">{t.stratTarget2030}</div>
                      <div className="font-bold">{tg.target_value ?? '-'} {tg.unit}</div>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {tg.data_source} • {t.lastUpdated}: {new Date(tg.updated_at).toLocaleDateString()}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
