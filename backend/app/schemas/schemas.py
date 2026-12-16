from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


LanguageCode = Literal["uz", "ru", "en"]
VerificationStatus = Literal["verified", "estimated", "pending_verification"]
ApprovalStatus = Literal["draft", "pending_approval", "approved", "rejected", "archived"]
PropertyAvailabilityStatus = Literal["available", "reserved", "allocated", "pending_verification"]
InquiryStatus = Literal["new", "under_review", "assigned", "response_sent", "completed", "rejected"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    role: Literal["admin", "employee"] = "employee"
    department: Optional[str] = None
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[Literal["admin", "employee"]] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=8)


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    department: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class OpportunityIn(BaseModel):
    sector: str = Field(min_length=2, max_length=120)
    title_uz: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_zh: str = Field(min_length=2, max_length=255)
    description_uz: str = Field(min_length=2)
    description_ru: str = Field(min_length=2)
    description_en: str = Field(min_length=2)
    description_zh: str = Field(min_length=2)
    estimated_investment_usd: Optional[float] = Field(default=None, ge=0)
    currency: str = "USD"
    land_or_building_ref: Optional[str] = None
    raw_materials_info: Optional[str] = None
    infrastructure_info: Optional[str] = None
    financing_incentives_info: Optional[str] = None
    financial_estimates_json: Optional[Dict[str, Any]] = None
    risks_and_gaps: Optional[str] = None
    contact_note: Optional[str] = None
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class LandPlotIn(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    title_uz: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_zh: str = Field(min_length=2, max_length=255)
    location_mahalla: str = Field(min_length=2, max_length=255)
    area_hectares: Optional[float] = Field(default=None, gt=0)
    zoning_type: str = Field(min_length=2, max_length=120)
    utilities_summary: Optional[str] = None
    tenure_terms: Optional[str] = None
    availability_status: PropertyAvailabilityStatus = "pending_verification"
    latitude: Optional[float] = Field(default=None, ge=39.5, le=41.5)
    longitude: Optional[float] = Field(default=None, ge=67.5, le=69.8)
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class VacantBuildingIn(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    title_uz: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_zh: str = Field(min_length=2, max_length=255)
    location_mahalla: str = Field(min_length=2, max_length=255)
    total_area_sqm: Optional[float] = Field(default=None, gt=0)
    condition_summary: Optional[str] = None
    utilities_summary: Optional[str] = None
    ownership_or_lease_terms: Optional[str] = None
    availability_status: PropertyAvailabilityStatus = "pending_verification"
    latitude: Optional[float] = Field(default=None, ge=39.5, le=41.5)
    longitude: Optional[float] = Field(default=None, ge=67.5, le=69.8)
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class DistrictResourceIn(BaseModel):
    category: Literal["agriculture", "raw_material", "workforce"]
    title_uz: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_zh: str = Field(min_length=2, max_length=255)
    unit: Optional[str] = None
    annual_volume_or_count: Optional[str] = None
    seasonality_or_notes: Optional[str] = None
    aggregation_note: str = "District-level aggregated verified figure"
    responsible_employee_id: Optional[str] = None
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class IncentiveProgramIn(BaseModel):
    category: Literal["tax_benefit", "bank_financing", "government_program"]
    title_uz: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_zh: str = Field(min_length=2, max_length=255)
    eligibility_summary: str = Field(min_length=2)
    terms_summary: str = Field(min_length=2)
    issuing_authority: Optional[str] = None
    legal_reference: Optional[str] = None
    responsible_employee_id: Optional[str] = None
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class LocalDemandIn(BaseModel):
    demand_type: Literal["import_substitution", "government_procurement"]
    title_uz: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_zh: str = Field(min_length=2, max_length=255)
    hs_or_category: Optional[str] = None
    aggregated_volume_or_value: Optional[str] = None
    responsible_employee_id: Optional[str] = None
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class SuccessfulProjectIn(BaseModel):
    sector: str = Field(min_length=2, max_length=120)
    status_label: Literal["operating", "completed"] = "operating"
    title_uz: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_zh: str = Field(min_length=2, max_length=255)
    summary_uz: str = Field(min_length=2)
    summary_ru: str = Field(min_length=2)
    summary_en: str = Field(min_length=2)
    summary_zh: str = Field(min_length=2)
    public_disclosure_approved: bool = False
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class IndicatorUpdateIn(BaseModel):
    value_text: str = Field(min_length=1, max_length=120)
    unit: Optional[str] = None
    data_source: str = Field(min_length=2, max_length=255)
    verification_status: VerificationStatus = "verified"
    is_public: bool = True


class ApprovalActionIn(BaseModel):
    action: Literal["submit", "approve", "reject", "unpublish", "publish", "archive"]
    rejection_reason: Optional[str] = None


class EconomicSectorIn(BaseModel):
    slug: str = Field(min_length=2, max_length=80)
    display_order: str = Field(default="12", max_length=16)
    icon_name: str = Field(default="Layers", max_length=64)
    name_uz: str = Field(min_length=2, max_length=255)
    name_en: str = Field(min_length=2, max_length=255)
    name_ru: str = Field(min_length=2, max_length=255)
    overview_uz: str = Field(min_length=2)
    overview_en: str = Field(min_length=2)
    overview_ru: str = Field(min_length=2)
    statistics_json: Optional[List[Dict[str, Any]]] = None
    chart_data_json: Optional[List[Dict[str, Any]]] = None
    infrastructure_uz: Optional[str] = None
    infrastructure_en: Optional[str] = None
    infrastructure_ru: Optional[str] = None
    raw_materials_uz: Optional[str] = None
    raw_materials_en: Optional[str] = None
    raw_materials_ru: Optional[str] = None
    verification_status: VerificationStatus = "pending_verification"
    source_reference: Optional[str] = None


class LeadershipQRUpdateIn(BaseModel):
    official_name: Optional[str] = Field(default=None, max_length=255)
    official_contact: Optional[str] = Field(default=None, max_length=255)
    responsible_employee_id: Optional[str] = Field(default=None, max_length=36)
    is_active: Optional[bool] = None


class QRTrackIn(BaseModel):
    qr_slug: str = Field(min_length=2, max_length=64)
    language: LanguageCode = "en"
    landing_path: str = "/"
    session_token: Optional[str] = None


class VisitTrackIn(BaseModel):
    path: str = Field(default="/", max_length=255)
    language: LanguageCode = "en"
    qr_source_slug: Optional[str] = Field(default=None, max_length=64)
    traffic_source: Optional[Literal["qr", "direct", "referral"]] = None
    session_token: Optional[str] = None


class ProjectViewTrackIn(BaseModel):
    language: LanguageCode = "en"
    qr_source_slug: Optional[str] = Field(default=None, max_length=64)
    session_token: Optional[str] = None


class InquiryUpdateIn(BaseModel):
    status: Optional[InquiryStatus] = None
    assigned_to_id: Optional[str] = None
    internal_notes: Optional[str] = None
    history_note: Optional[str] = None


class InquiryHistoryNoteIn(BaseModel):
    note: str = Field(min_length=2, max_length=2000)
    status: Optional[InquiryStatus] = None


class AIConsultRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)
    language: LanguageCode = "en"
    compare_opportunity_ids: Optional[List[str]] = None
    generate_passport_draft: bool = False


class PassportRequest(BaseModel):
    opportunity_id: Optional[str] = None
    language: LanguageCode = "en"
    custom_project_name: Optional[str] = Field(default=None, max_length=255)
    custom_sector: Optional[str] = Field(default=None, max_length=120)
    custom_estimated_investment_usd: Optional[float] = Field(default=None, ge=0)
    custom_description: Optional[str] = Field(default=None, max_length=3000)
    include_financial_estimates: bool = True
    assumed_equity_ratio_pct: Optional[float] = Field(default=40.0, ge=0, le=100)
    assumed_payback_years: Optional[float] = Field(default=None, gt=0, le=50)


TimeSeriesDomain = Literal[
    "economy_gdp",
    "investment_dynamics",
    "export_import",
    "industrial_output",
    "demography_population",
    "demography_structure",
]


class EconomicTimeSeriesIn(BaseModel):
    domain: TimeSeriesDomain
    metric_key: str = Field(min_length=2, max_length=80)
    year: int = Field(ge=2000, le=2050)
    period_label: Optional[str] = Field(default=None, max_length=64)
    title_uz: str = Field(min_length=2, max_length=255)
    title_en: str = Field(min_length=2, max_length=255)
    title_ru: str = Field(min_length=2, max_length=255)
    value: float
    secondary_value: Optional[float] = None
    secondary_label_uz: Optional[str] = None
    secondary_label_en: Optional[str] = None
    secondary_label_ru: Optional[str] = None
    unit: str = Field(min_length=1, max_length=64)
    data_source: str = Field(min_length=2, max_length=255)
    verification_status: VerificationStatus = "pending_verification"
    responsible_employee_id: Optional[str] = None


class TerritoryProfileIn(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    territory_type: Literal["mahalla", "industrial_zone", "agro_cluster"] = "mahalla"
    year: int = Field(default=2026, ge=2000, le=2050)
    name_uz: str = Field(min_length=2, max_length=255)
    name_en: str = Field(min_length=2, max_length=255)
    name_ru: str = Field(min_length=2, max_length=255)
    population_count: Optional[int] = Field(default=None, ge=0)
    area_hectares: Optional[float] = Field(default=None, gt=0)
    unit: str = Field(default="residents / ha", min_length=1, max_length=64)
    specialization_uz: str = Field(min_length=2)
    specialization_en: str = Field(min_length=2)
    specialization_ru: str = Field(min_length=2)
    infrastructure_summary: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=39.5, le=41.5)
    longitude: Optional[float] = Field(default=None, ge=67.5, le=69.8)
    data_source: str = Field(min_length=2, max_length=255)
    verification_status: VerificationStatus = "pending_verification"
    responsible_employee_id: Optional[str] = None


class DistrictEnterpriseIn(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    sector: str = Field(min_length=2, max_length=120)
    year: int = Field(default=2026, ge=1990, le=2050)
    activity_uz: str = Field(min_length=2)
    activity_en: str = Field(min_length=2)
    activity_ru: str = Field(min_length=2)
    mahalla: Optional[str] = None
    capacity_value: Optional[str] = None
    unit: str = Field(default="units / year", min_length=1, max_length=64)
    employees_range: Optional[str] = None
    public_disclosure_approved: bool = False
    data_source: str = Field(min_length=2, max_length=255)
    verification_status: VerificationStatus = "pending_verification"
    responsible_employee_id: Optional[str] = None


class Strategy2030TargetIn(BaseModel):
    pillar_uz: str = Field(min_length=2, max_length=255)
    pillar_en: str = Field(min_length=2, max_length=255)
    pillar_ru: str = Field(min_length=2, max_length=255)
    target_name_uz: str = Field(min_length=2, max_length=255)
    target_name_en: str = Field(min_length=2, max_length=255)
    target_name_ru: str = Field(min_length=2, max_length=255)
    year: int = Field(default=2030, ge=2024, le=2040)
    baseline_year: Optional[int] = Field(default=None, ge=2000, le=2035)
    baseline_value: Optional[float] = None
    target_value: Optional[float] = None
    current_value: Optional[float] = None
    unit: str = Field(min_length=1, max_length=64)
    data_source: str = Field(min_length=2, max_length=255)
    verification_status: VerificationStatus = "pending_verification"
    responsible_employee_id: Optional[str] = None
