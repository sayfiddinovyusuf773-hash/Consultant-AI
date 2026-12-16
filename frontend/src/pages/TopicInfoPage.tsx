import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Bot, FileText, Info, MessageSquarePlus, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { PublicOverview } from '../types';
import { pickLocalized } from '../i18n/translations';
import { VerificationBadge } from '../components/StatusBadge';

export const TopicInfoPage: React.FC = () => {
  const { topic } = useParams<{ topic: string }>();
  const { language, t } = useApp();
  const [overview, setOverview] = useState<PublicOverview | null>(null);

  useEffect(() => {
    apiRequest<PublicOverview>('/public/overview').then(setOverview).catch(() => setOverview(null));
  }, []);

  const titleByTopic: Record<string, string> = {
    'why-mirzaobod': t.hNavWhy,
    news: t.hNavNews,
    events: t.hNavEvents,
    about: t.hNavAbout,
    demography: t.subNavDemography,
    'region-profile': t.subNavRegion,
  };

  const pageTitle = (topic && titleByTopic[topic]) || t.brandTag;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-[#060d1f] via-[#072219] to-[#0b1f3a] text-white p-8 shadow-premium border border-cyan-400/20">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
          <Info className="h-4 w-4" />
          {t.brandTag}
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">{pageTitle}</h1>
        <p className="mt-2 text-sm text-slate-300 max-w-2xl">{t.heroSubtitle}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/ai-consultant" className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950">
            <Bot className="h-4 w-4" /> {t.ctaConsultAI}
          </Link>
          <Link to="/contact" className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/20 px-4 py-2 text-xs font-semibold text-white">
            <MessageSquarePlus className="h-4 w-4" /> {t.ctaSubmitInquiry}
          </Link>
          <Link to="/passport" className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white">
            <FileText className="h-4 w-4" /> {t.ctaGeneratePassport}
          </Link>
        </div>
      </div>

      {overview && (
        <div className="grid gap-4 sm:grid-cols-2">
          {overview.indicators.map((ind) => (
            <div key={ind.id} className="glass-panel rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {pickLocalized(ind as unknown as Record<string, unknown>, 'label', language)}
                </span>
                <VerificationBadge status={ind.verification_status} />
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-cyan-300">
                {ind.verification_status === 'pending_verification' ? t.notEntered : ind.value_text}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{ind.data_source}</div>
            </div>
          ))}
        </div>
      )}

      {(topic === 'news' || topic === 'events') && (
        <div className="glass-panel rounded-3xl p-8 text-center space-y-3">
          <ShieldCheck className="h-8 w-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <h2 className="text-lg font-bold">{t.notEntered}</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 max-w-lg mx-auto">{t.emptyStateDesc}</p>
          <Link to="/sectors" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-cyan-300">
            {t.ctaExploreSectors} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
};
