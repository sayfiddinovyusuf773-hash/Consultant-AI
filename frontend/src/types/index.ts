export type LanguageCode = 'uz' | 'en' | 'ru';
export type ThemeMode = 'dark' | 'light';

export type VerificationStatus = 'verified' | 'estimated' | 'pending_verification';
export type ApprovalStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'archived';
export type PropertyAvailabilityStatus = 'available' | 'reserved' | 'allocated' | 'pending_verification';
export type InquiryStatus = 'new' | 'under_review' | 'assigned' | 'response_sent' | 'completed' | 'rejected';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'employee';
  department?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DistrictIndicator {
  id: string;
  indicator_key: string;
  label_uz: string;
  label_ru: string;
  label_en: string;
  label_zh: string;
  value_text: string;
  unit?: string | null;
  data_source: string;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  updated_at: string;
}

export interface PublicOverview {
  jurisdiction: string;
  map_center: { lat: number; lng: number };
  verified_counts: {
    opportunities: number;
    land_plots: number;
    vacant_buildings: number;
    resources: number;
    incentives: number;
    local_demand: number;
    successful_projects: number;
  };
  indicators: DistrictIndicator[];
  sector_breakdown: Array<{
    sector: string;
    count: number;
    total_estimated_usd: number;
  }>;
  ai_provider_configured: boolean;
  ai_provider_name: string;
}

export interface InvestmentOpportunity {
  id: string;
  district_name: string;
  sector: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  title_zh: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  description_zh: string;
  estimated_investment_usd?: number | null;
  currency: string;
  land_or_building_ref?: string | null;
  raw_materials_info?: string | null;
  infrastructure_info?: string | null;
  financing_incentives_info?: string | null;
  financial_estimates_json?: Record<string, unknown> | null;
  risks_and_gaps?: string | null;
  contact_note?: string | null;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  is_archived?: boolean;
  document_original_name?: string | null;
  source_reference?: string | null;
  rejection_reason?: string | null;
  created_at: string;
}

export interface LandPlot {
  id: string;
  code: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  title_zh: string;
  location_mahalla: string;
  area_hectares?: number | null;
  zoning_type: string;
  utilities_summary?: string | null;
  tenure_terms?: string | null;
  availability_status?: PropertyAvailabilityStatus;
  latitude?: number | null;
  longitude?: number | null;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  is_archived?: boolean;
  document_original_name?: string | null;
  source_reference?: string | null;
  rejection_reason?: string | null;
  created_at: string;
}

export interface VacantBuilding {
  id: string;
  code: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  title_zh: string;
  location_mahalla: string;
  total_area_sqm?: number | null;
  condition_summary?: string | null;
  utilities_summary?: string | null;
  ownership_or_lease_terms?: string | null;
  availability_status?: PropertyAvailabilityStatus;
  latitude?: number | null;
  longitude?: number | null;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  is_archived?: boolean;
  document_original_name?: string | null;
  source_reference?: string | null;
  rejection_reason?: string | null;
  created_at: string;
}

export interface DistrictResource {
  id: string;
  category: 'agriculture' | 'raw_material' | 'workforce';
  title_uz: string;
  title_ru: string;
  title_en: string;
  title_zh: string;
  unit?: string | null;
  annual_volume_or_count?: string | null;
  seasonality_or_notes?: string | null;
  aggregation_note: string;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  source_reference?: string | null;
  rejection_reason?: string | null;
}

export interface IncentiveProgram {
  id: string;
  category: 'tax_benefit' | 'bank_financing' | 'government_program';
  title_uz: string;
  title_ru: string;
  title_en: string;
  title_zh: string;
  eligibility_summary: string;
  terms_summary: string;
  issuing_authority?: string | null;
  legal_reference?: string | null;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  source_reference?: string | null;
  rejection_reason?: string | null;
}

export interface LocalDemandRecord {
  id: string;
  demand_type: 'import_substitution' | 'government_procurement';
  title_uz: string;
  title_ru: string;
  title_en: string;
  title_zh: string;
  hs_or_category?: string | null;
  aggregated_volume_or_value?: string | null;
  aggregation_level: string;
  privacy_compliance_note: string;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  source_reference?: string | null;
  rejection_reason?: string | null;
}

export interface SuccessfulProject {
  id: string;
  sector: string;
  status_label: 'operating' | 'completed';
  title_uz: string;
  title_ru: string;
  title_en: string;
  title_zh: string;
  summary_uz: string;
  summary_ru: string;
  summary_en: string;
  summary_zh: string;
  public_disclosure_approved: boolean;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  source_reference?: string | null;
  rejection_reason?: string | null;
}

export interface AIConsultResponse {
  jurisdiction: string;
  language: LanguageCode;
  provider_name: string;
  provider_model?: string | null;
  provider_configured: boolean;
  provider_error?: string | null;
  answer: string;
  disclaimer: string;
  matched_opportunities: Array<{
    id: string;
    title: string;
    sector: string;
    estimated_investment_usd?: number | null;
    verification_status: string;
    land_or_building_ref?: string | null;
    raw_materials_info?: string | null;
    source_reference?: string | null;
  }>;
  matched_land_plots: Array<{
    id: string;
    code: string;
    title: string;
    mahalla: string;
    area_hectares?: number | null;
    zoning: string;
    verification_status: string;
  }>;
  matched_buildings: Array<{
    id: string;
    code: string;
    title: string;
    mahalla: string;
    total_area_sqm?: number | null;
    verification_status: string;
  }>;
  matched_resources: Array<{
    id: string;
    category: string;
    title: string;
    volume?: string | null;
    unit?: string | null;
    verification_status: string;
  }>;
  matched_incentives: Array<{
    id: string;
    category: string;
    title: string;
    terms: string;
    verification_status: string;
  }>;
  comparison: Array<{
    id: string;
    title: string;
    sector: string;
    estimated_investment_usd?: number | null;
    land_or_building_ref: string;
    infrastructure_info: string;
    verification_status: string;
  }>;
  passport_draft?: Record<string, unknown> | null;
  missing_gaps: string[];
}

export interface EconomicSector {
  id: string;
  slug: string;
  display_order: string;
  icon_name: string;
  name_uz: string;
  name_en: string;
  name_ru: string;
  overview_uz: string;
  overview_en: string;
  overview_ru: string;
  statistics_json?: Array<{
    label_uz: string;
    label_en: string;
    label_ru: string;
    value: string;
    unit?: string;
  }> | null;
  chart_data_json?: Array<{ label: string; value: number }> | null;
  infrastructure_uz?: string | null;
  infrastructure_en?: string | null;
  infrastructure_ru?: string | null;
  raw_materials_uz?: string | null;
  raw_materials_en?: string | null;
  raw_materials_ru?: string | null;
  documents_json?: Array<{
    title: string;
    stored_name: string;
    uploaded_at: string;
  }> | null;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  source_reference?: string | null;
  rejection_reason?: string | null;
  updated_at: string;
}

export interface SectorDetailResponse {
  sector: EconomicSector;
  opportunities: InvestmentOpportunity[];
  successful_projects: SuccessfulProject[];
  land_plots: LandPlot[];
  vacant_buildings: VacantBuilding[];
  resources: DistrictResource[];
  incentives: IncentiveProgram[];
}

export interface LeadershipQRItem {
  id: string;
  role_key: string;
  role_title_uz: string;
  role_title_ru: string;
  role_title_en: string;
  official_name?: string | null;
  official_contact?: string | null;
  responsible_employee_id?: string | null;
  qr_slug: string;
  target_url: string;
  is_active: boolean;
  visits: number;
  inquiries: number;
  language_breakdown: Record<string, number>;
}

export interface InvestorInquiry {
  id: string;
  reference_code: string;
  investor_name: string;
  organization?: string | null;
  country?: string | null;
  email: string;
  phone?: string | null;
  preferred_language: LanguageCode;
  investment_amount_usd?: number | null;
  sector_interest?: string | null;
  target_entity_type?: string | null;
  target_entity_id?: string | null;
  qr_source_slug?: string | null;
  message: string;
  attachment_original_name?: string | null;
  status: InquiryStatus;
  assigned_to_id?: string | null;
  internal_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsSummary {
  privacy_notice: string;
  totals: {
    page_visits: number;
    qr_scans: number;
    inquiries: number;
  };
  visits_by_language: Array<{ language: string; count: number }>;
  top_paths: Array<{ path: string; count: number }>;
  inquiries_by_status: Array<{ status: string; count: number }>;
  inquiries_by_sector: Array<{ sector: string; count: number }>;
  qr_performance: Array<{
    role_key: string;
    role_title_en: string;
    qr_slug: string;
    scans: number;
    inquiries: number;
  }>;
  approval_queue: Array<{
    module: string;
    draft: number;
    pending_approval: number;
    approved: number;
    rejected: number;
  }>;
}

export type TimeSeriesDomain =
  | 'economy_gdp'
  | 'investment_dynamics'
  | 'export_import'
  | 'industrial_output'
  | 'demography_population'
  | 'demography_structure';

export interface EconomicTimeSeries {
  id: string;
  domain: TimeSeriesDomain;
  metric_key: string;
  year: number;
  period_label?: string | null;
  title_uz: string;
  title_en: string;
  title_ru: string;
  value: number;
  secondary_value?: number | null;
  secondary_label_uz?: string | null;
  secondary_label_en?: string | null;
  secondary_label_ru?: string | null;
  unit: string;
  data_source: string;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  updated_at: string;
}

export interface TerritoryProfile {
  id: string;
  code: string;
  territory_type: 'mahalla' | 'industrial_zone' | 'agro_cluster';
  year: number;
  name_uz: string;
  name_en: string;
  name_ru: string;
  population_count?: number | null;
  area_hectares?: number | null;
  unit: string;
  specialization_uz: string;
  specialization_en: string;
  specialization_ru: string;
  infrastructure_summary?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  data_source: string;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  updated_at: string;
}

export interface DistrictEnterprise {
  id: string;
  name: string;
  sector: string;
  year: number;
  activity_uz: string;
  activity_en: string;
  activity_ru: string;
  mahalla?: string | null;
  capacity_value?: string | null;
  unit: string;
  employees_range?: string | null;
  public_disclosure_approved: boolean;
  data_source: string;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  updated_at: string;
}

export interface Strategy2030Target {
  id: string;
  pillar_uz: string;
  pillar_en: string;
  pillar_ru: string;
  target_name_uz: string;
  target_name_en: string;
  target_name_ru: string;
  year: number;
  baseline_year?: number | null;
  baseline_value?: number | null;
  target_value?: number | null;
  current_value?: number | null;
  unit: string;
  data_source: string;
  verification_status: VerificationStatus;
  approval_status: ApprovalStatus;
  is_public: boolean;
  updated_at: string;
}
