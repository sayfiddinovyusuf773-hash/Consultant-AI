import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FileText,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { AIConsultResponse, InvestmentOpportunity } from '../types';
import { pickLocalized } from '../i18n/translations';

interface AIStatus {
  provider_name: string;
  provider_model?: string | null;
  provider_configured: boolean;
  mode: string;
}

export const AIConsultantPage: React.FC = () => {
  const { language, t } = useApp();
  const [searchParams] = useSearchParams();
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [opportunities, setOpportunities] = useState<InvestmentOpportunity[]>([]);
  const [question, setQuestion] = useState(() => {
    const sec = searchParams.get('sector');
    return sec ? `${sec}: ` : '';
  });
  const [selectedCompare, setSelectedCompare] = useState<string[]>([]);
  const [includePassportDraft, setIncludePassportDraft] = useState(true);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<AIConsultResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<AIStatus>('/ai/status').then(setAiStatus).catch(() => undefined);
    apiRequest<InvestmentOpportunity[]>('/public/opportunities')
      .then(setOpportunities)
      .catch(() => setOpportunities([]));
  }, []);

  const toggleCompare = (id: string) => {
    setSelectedCompare((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AIConsultResponse>('/ai/consult', {
        method: 'POST',
        body: JSON.stringify({
          question: question.trim(),
          language,
          compare_opportunity_ids: selectedCompare.length ? selectedCompare : undefined,
          generate_passport_draft: includePassportDraft,
        }),
      });
      setResponse(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts: Record<string, string[]> = {
    uz: [
      "Mirzaobod tumanida qishloq xo'jaligi va qayta ishlash bo'yicha tasdiqlangan loyihalar bormi?",
      "Mavjud yer maydonlari, bo'sh binolar va imtiyozlarni tahlil qilib bering.",
    ],
    en: [
      'What verified investment opportunities, land plots, and raw materials exist in Mirzaobod District?',
      'Compare available projects and highlight missing verified information.',
    ],
    ru: [
      'Какие подтвержденные проекты и земельные участки есть в Мирзаабадском районе?',
      'Проанализируйте доступные ресурсы, льготы и недостающие данные.',
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="glass-dark text-white rounded-3xl p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">CONSULTANT AI — Mirzaobod</h1>
              <p className="text-xs sm:text-sm text-emerald-200/90">{t.brandTag} (UZ • EN • RU)</p>
            </div>
          </div>

          {aiStatus && (
            <div
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold border ${
                aiStatus.provider_configured
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
              }`}
            >
              {aiStatus.provider_configured ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  {t.aiProviderActive}: {aiStatus.provider_name} ({aiStatus.provider_model})
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4" />
                  {t.aiProviderOff}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleConsult} className="glass-panel rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-900 dark:text-emerald-300 mb-2">
                {t.navAI} ({language.toUpperCase()})
              </label>
              <textarea
                rows={4}
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.aiPromptPlaceholder}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 p-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              {(samplePrompts[language] || samplePrompts.uz).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setQuestion(p)}
                  className="block w-full text-left rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 px-3 py-2 text-xs text-forest-900 dark:text-emerald-200 transition"
                >
                  {p}
                </button>
              ))}
            </div>

            {opportunities.length > 0 && (
              <div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.compareBtn} (max 3)
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {opportunities.map((o) => (
                    <label
                      key={o.id}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-900 px-2.5 py-1.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCompare.includes(o.id)}
                        onChange={() => toggleCompare(o.id)}
                      />
                      <span className="truncate font-medium">
                        {pickLocalized(o as unknown as Record<string, unknown>, 'title', language)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includePassportDraft}
                onChange={(e) => setIncludePassportDraft(e.target.checked)}
              />
              {t.navPassport}
            </label>

            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-400/30 p-3 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 dark:bg-emerald-500 dark:text-forest-950 px-5 py-3 text-sm font-bold text-white hover:opacity-95 disabled:opacity-60 transition"
            >
              <Send className="h-4 w-4" />
              {loading ? t.aiAnalyzing : t.aiSubmitBtn}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {!response ? (
            <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
              <Sparkles className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h2 className="text-lg font-bold text-forest-950 dark:text-white">{t.navAI}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
                {t.heroSubtitle}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {response.language.toUpperCase()}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {response.provider_configured ? `${response.provider_name} (${response.provider_model})` : t.aiProviderOff}
                  </span>
                </div>
                <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {response.answer}
                </pre>
                <div className="mt-4 rounded-xl bg-slate-100 dark:bg-navy-900 p-3 text-xs text-slate-700 dark:text-slate-300">
                  {response.disclaimer}
                </div>
              </div>

              {response.missing_gaps.length > 0 && (
                <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-amber-900 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    {t.aiGapsTitle}
                  </div>
                  <ul className="list-disc pl-5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    {response.missing_gaps.map((g) => (
                      <li key={g}>{g}</li>
                    ))}
                  </ul>
                  <div className="pt-2">
                    <Link
                      to="/contact"
                      className="inline-flex items-center rounded-lg bg-amber-900 dark:bg-amber-500 dark:text-forest-950 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {t.contactResponsibleBtn}
                    </Link>
                  </div>
                </div>
              )}

              {response.passport_draft && (
                <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase text-azure-700 dark:text-azure-300">{t.navPassport}</div>
                    <div className="text-sm font-bold text-forest-950 dark:text-white">
                      {String(response.passport_draft.project_name)}
                    </div>
                  </div>
                  <Link
                    to="/passport"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 dark:bg-emerald-500 dark:text-forest-950 px-4 py-2 text-xs font-bold text-white shrink-0"
                  >
                    <FileText className="h-4 w-4" />
                    {t.passportDownloadBtn}
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
