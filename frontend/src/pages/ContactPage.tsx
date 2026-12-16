import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, MessageSquarePlus, Search, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { InvestorInquiry } from '../types';

export const ContactPage: React.FC = () => {
  const { language, qrSource, t } = useApp();
  const [searchParams] = useSearchParams();

  const [investorName, setInvestorName] = useState('');
  const [organization, setOrganization] = useState('');
  const [country, setCountry] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [sectorInterest, setSectorInterest] = useState(searchParams.get('sector') || '');
  const [message, setMessage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [trackCode, setTrackCode] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackResult, setTrackResult] = useState<{
    reference_code: string;
    status: string;
    sector_interest?: string;
    updated_at: string;
  } | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('investor_name', investorName);
      fd.append('email', email);
      fd.append('message', message);
      fd.append('preferred_language', language);
      if (organization) fd.append('organization', organization);
      if (country) fd.append('country', country);
      if (phone) fd.append('phone', phone);
      if (investmentAmount) fd.append('investment_amount_usd', investmentAmount);
      if (sectorInterest) fd.append('sector_interest', sectorInterest);
      if (searchParams.get('entityType')) fd.append('target_entity_type', searchParams.get('entityType')!);
      if (searchParams.get('entityId')) fd.append('target_entity_id', searchParams.get('entityId')!);
      if (qrSource) fd.append('qr_source_slug', qrSource);
      if (file) fd.append('attachment', file);

      const res = await apiRequest<InvestorInquiry>('/inquiries', {
        method: 'POST',
        body: fd,
      });
      setSubmittedRef(res.reference_code);
      setInvestorName('');
      setOrganization('');
      setCountry('');
      setPhone('');
      setInvestmentAmount('');
      setMessage('');
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackResult(null);
    try {
      const res = await apiRequest<typeof trackResult>(
        `/inquiries/track?reference_code=${encodeURIComponent(trackCode)}&email=${encodeURIComponent(trackEmail)}`
      );
      setTrackResult(res);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Not found');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
          <MessageSquarePlus className="h-4 w-4" />
          {t.brandTag}
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-forest-950 dark:text-white">{t.contactTitle}</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
          {submittedRef && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-4 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold">{t.contactSuccess}</div>
                <p className="mt-1">
                  {t.contactRefLabel}: <strong className="text-sm">{submittedRef}</strong>
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-400/30 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t.fullNameLabel}</label>
              <input type="text" required value={investorName} onChange={(e) => setInvestorName(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.companyLabel}</label>
              <input type="text" value={organization} onChange={(e) => setOrganization(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t.emailLabel}</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.phoneLabel}</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t.countryLabel}</label>
              <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.amountLabel}</label>
              <input type="number" min="0" value={investmentAmount} onChange={(e) => setInvestmentAmount(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">{t.sectorLabel}</label>
            <input type="text" value={sectorInterest} onChange={(e) => setSectorInterest(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">{t.messageLabel}</label>
            <textarea rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 p-3 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">{t.attachmentLabel}</label>
            <label className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-white/20 bg-white dark:bg-navy-900 px-4 py-3 text-xs cursor-pointer hover:border-emerald-400">
              <Upload className="h-4 w-4 text-emerald-600" />
              <span>{file ? file.name : t.attachmentLabel}</span>
              <input type="file" className="hidden" accept=".pdf,.doc,.docx,.xlsx,.xls,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <button type="submit" disabled={submitting} className="w-full rounded-xl bg-forest-900 dark:bg-emerald-500 dark:text-forest-950 px-5 py-3 text-sm font-bold text-white hover:opacity-95 disabled:opacity-60 transition">
            {t.contactSubmitBtn}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleTrack} className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Search className="h-5 w-5 text-azure-600 dark:text-azure-400" />
              {t.contactTrackTitle}
            </h2>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.contactRefLabel}</label>
              <input type="text" required value={trackCode} onChange={(e) => setTrackCode(e.target.value)} placeholder="MRZ-XXXXXXXX" className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm uppercase" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.emailLabel}</label>
              <input type="email" required value={trackEmail} onChange={(e) => setTrackEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-900 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-azure-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-azure-700 transition">
              {t.contactTrackBtn}
            </button>
            {trackError && <p className="text-xs text-red-500">{trackError}</p>}
            {trackResult && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3.5 text-xs space-y-1">
                <div><strong>{t.contactRefLabel}:</strong> {trackResult.reference_code}</div>
                <div><strong>Status:</strong> <span className="uppercase font-bold text-emerald-700 dark:text-emerald-300">{trackResult.status}</span></div>
                <div><strong>{t.lastUpdated}:</strong> {new Date(trackResult.updated_at).toLocaleString()}</div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
