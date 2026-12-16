import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, FileText, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, downloadBlob } from '../services/api';
import { InvestmentOpportunity } from '../types';
import { pickLocalized } from '../i18n/translations';

interface PassportPreviewData {
  generated_at: string;
  jurisdiction: string;
  project_name: string;
  sector: string;
  estimated_investment_amount: string;
  verification_tag: string;
  source_reference: string;
  description: string;
  land_or_building_summary: string;
  verified_land_plots: string[];
  verified_buildings: string[];
  raw_materials_info: string;
  verified_district_resources: string[];
  infrastructure_info: string;
  financing_summary: string;
  verified_incentives: string[];
  financial_estimates: string[];
  risks_and_missing_info: string[];
  contact_details: string;
}

export const PassportPage: React.FC = () => {
  const { language, t } = useApp();
  const [searchParams] = useSearchParams();
  const [opportunities, setOpportunities] = useState<InvestmentOpportunity[]>([]);
  const [opportunityId, setOpportunityId] = useState(searchParams.get('opportunityId') || '');
  const [customName, setCustomName] = useState('');
  const [customSector, setCustomSector] = useState('');
  const [customInvestment, setCustomInvestment] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [equityPct, setEquityPct] = useState('40');
  const [paybackYears, setPaybackYears] = useState('4');
  const [includeEstimates, setIncludeEstimates] = useState(true);
  const [preview, setPreview] = useState<PassportPreviewData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<InvestmentOpportunity[]>('/public/opportunities')
      .then(setOpportunities)
      .catch(() => setOpportunities([]));
  }, []);

  const buildPayload = () => ({
    opportunity_id: opportunityId || null,
    language,
    custom_project_name: opportunityId ? null : customName || 'Mirzaobod Investment Concept',
    custom_sector: opportunityId ? null : customSector || 'Agro-processing / Industry',
    custom_estimated_investment_usd:
      !opportunityId && customInvestment ? Number(customInvestment) : null,
    custom_description: opportunityId ? null : customDescription || null,
    include_financial_estimates: includeEstimates,
    assumed_equity_ratio_pct: equityPct ? Number(equityPct) : 40,
    assumed_payback_years: paybackYears ? Number(paybackYears) : null,
  });

  const handlePreview = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest<PassportPreviewData>('/passport/preview', {
        method: 'POST',
        body: JSON.stringify(buildPayload()),
      });
      setPreview(data);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    setLoading(true);
    try {
      const blob = await downloadBlob('/passport/generate', buildPayload());
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Mirzaobod_Project_Passport.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
          <FileText className="h-4 w-4" />
          Downloadable PDF Investment Passport
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-forest-950">{t.navPassport}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Generates structured PDF documents distinguishing verified Mirzaobod District facts from explicit financial estimates and missing data.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handlePreview} className="lg:col-span-5 glass-panel rounded-2xl p-6 shadow-glass space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Approved Mirzaobod Opportunity (or build custom scenario)
            </label>
            <select
              value={opportunityId}
              onChange={(e) => setOpportunityId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">— Custom Investor Scenario —</option>
              {opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {pickLocalized(o as unknown as Record<string, unknown>, 'title', language)} ({o.sector})
                </option>
              ))}
            </select>
          </div>

          {!opportunityId && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project Name</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Mirzaobod Fruit Processing Line"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sector</label>
                  <input
                    type="text"
                    value={customSector}
                    onChange={(e) => setCustomSector(e.target.value)}
                    placeholder="e.g., Agro-processing"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estimated CapEx (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={customInvestment}
                    onChange={(e) => setCustomInvestment(e.target.value)}
                    placeholder="e.g., 500000"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="Project scope in Mirzaobod District..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
                />
              </div>
            </>
          )}

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-3">
            <label className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <input
                type="checkbox"
                checked={includeEstimates}
                onChange={(e) => setIncludeEstimates(e.target.checked)}
              />
              Include Indicative Financial Estimates (Explicit Assumptions)
            </label>
            {includeEstimates && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                    Assumed Equity (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={equityPct}
                    onChange={(e) => setEquityPct(e.target.value)}
                    className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                    Assumed Payback (Yrs)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    step="0.5"
                    value={paybackYears}
                    onChange={(e) => setPaybackYears(e.target.value)}
                    className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-forest-800 dark:border-emerald-400/40 bg-white dark:bg-navy-900 px-4 py-2.5 text-xs font-bold text-forest-900 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-navy-800 transition"
            >
              <Eye className="h-4 w-4" />
              {t.passportPreviewBtn}
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 dark:bg-emerald-500 dark:text-forest-950 px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 transition"
            >
              <Download className="h-4 w-4" />
              {t.passportDownloadBtn}
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 shadow-glass">
          {!preview ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Click <strong>Preview</strong> to inspect the structured Mirzaobod Project Passport or click <strong>Download PDF</strong> directly.
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="border-b border-slate-200 pb-3">
                <div className="text-[11px] font-bold uppercase text-emerald-700">{preview.jurisdiction}</div>
                <h2 className="text-xl font-extrabold text-forest-950 mt-1">{preview.project_name}</h2>
                <div className="text-slate-600 mt-1">
                  Sector: <strong>{preview.sector}</strong> • Investment: <strong>{preview.estimated_investment_amount}</strong>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-forest-900">Description</h3>
                <p className="mt-1 text-slate-700">{preview.description}</p>
              </div>

              <div>
                <h3 className="font-bold text-forest-900">Land & Buildings (Verified Registry)</h3>
                <ul className="mt-1 list-disc pl-5 text-slate-700 space-y-0.5">
                  <li>{preview.land_or_building_summary}</li>
                  {preview.verified_land_plots.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                  {preview.verified_buildings.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-forest-900">Raw Materials & Infrastructure</h3>
                <p className="mt-1 text-slate-700">{preview.raw_materials_info}</p>
                <p className="mt-1 text-slate-700">{preview.infrastructure_info}</p>
              </div>

              <div>
                <h3 className="font-bold text-forest-900">Verified Financing & Incentives</h3>
                <ul className="mt-1 list-disc pl-5 text-slate-700 space-y-0.5">
                  {preview.verified_incentives.map((inc) => (
                    <li key={inc}>{inc}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                <h3 className="font-bold text-amber-900 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" />
                  Financial Estimates (Explicit Assumptions) & Risks
                </h3>
                <ul className="mt-1 list-disc pl-5 text-amber-900 space-y-0.5">
                  {preview.financial_estimates.map((est) => (
                    <li key={est}>{est}</li>
                  ))}
                  {preview.risks_and_missing_info.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="text-slate-600 pt-2 border-t border-slate-100">
                <strong>Contact:</strong> {preview.contact_details}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
