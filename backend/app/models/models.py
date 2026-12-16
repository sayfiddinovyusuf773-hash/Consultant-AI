import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="employee", index=True)  # admin | employee
    department = Column(String(255), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class InvestmentOpportunity(Base):
    __tablename__ = "investment_opportunities"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    sector = Column(String(120), nullable=False, index=True)
    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_zh = Column(String(255), nullable=False)
    description_uz = Column(Text, nullable=False)
    description_ru = Column(Text, nullable=False)
    description_en = Column(Text, nullable=False)
    description_zh = Column(Text, nullable=False)
    estimated_investment_usd = Column(Float, nullable=True)
    currency = Column(String(16), nullable=False, default="USD")
    land_or_building_ref = Column(String(255), nullable=True)
    raw_materials_info = Column(Text, nullable=True)
    infrastructure_info = Column(Text, nullable=True)
    financing_incentives_info = Column(Text, nullable=True)
    financial_estimates_json = Column(JSON, nullable=True)
    risks_and_gaps = Column(Text, nullable=True)
    contact_note = Column(String(255), nullable=True)

    document_path = Column(String(500), nullable=True)
    document_original_name = Column(String(255), nullable=True)

    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    is_archived = Column(Boolean, nullable=False, default=False, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class LandPlot(Base):
    __tablename__ = "land_plots"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    code = Column(String(64), unique=True, nullable=False, index=True)
    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_zh = Column(String(255), nullable=False)
    location_mahalla = Column(String(255), nullable=False)
    area_hectares = Column(Float, nullable=True)
    zoning_type = Column(String(120), nullable=False)
    utilities_summary = Column(Text, nullable=True)
    tenure_terms = Column(Text, nullable=True)
    availability_status = Column(String(32), nullable=False, default="pending_verification")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    document_path = Column(String(500), nullable=True)
    document_original_name = Column(String(255), nullable=True)

    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class VacantBuilding(Base):
    __tablename__ = "vacant_buildings"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    code = Column(String(64), unique=True, nullable=False, index=True)
    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_zh = Column(String(255), nullable=False)
    location_mahalla = Column(String(255), nullable=False)
    total_area_sqm = Column(Float, nullable=True)
    condition_summary = Column(Text, nullable=True)
    utilities_summary = Column(Text, nullable=True)
    ownership_or_lease_terms = Column(Text, nullable=True)
    availability_status = Column(String(32), nullable=False, default="pending_verification")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    document_path = Column(String(500), nullable=True)
    document_original_name = Column(String(255), nullable=True)

    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class DistrictResource(Base):
    __tablename__ = "district_resources"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    category = Column(String(64), nullable=False, index=True)
    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_zh = Column(String(255), nullable=False)
    unit = Column(String(64), nullable=True)
    annual_volume_or_count = Column(String(120), nullable=True)
    seasonality_or_notes = Column(Text, nullable=True)
    aggregation_note = Column(String(255), nullable=False, default="District-level aggregated verified figure")

    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class IncentiveProgram(Base):
    __tablename__ = "incentive_programs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    category = Column(String(64), nullable=False, index=True)
    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_zh = Column(String(255), nullable=False)
    eligibility_summary = Column(Text, nullable=False)
    terms_summary = Column(Text, nullable=False)
    issuing_authority = Column(String(255), nullable=True)
    legal_reference = Column(String(255), nullable=True)

    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class LocalDemandRecord(Base):
    __tablename__ = "local_demand_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    demand_type = Column(String(64), nullable=False, index=True)
    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_zh = Column(String(255), nullable=False)
    hs_or_category = Column(String(120), nullable=True)
    aggregated_volume_or_value = Column(String(120), nullable=True)
    aggregation_level = Column(String(64), nullable=False, default="district_aggregate")
    privacy_compliance_note = Column(
        String(255),
        nullable=False,
        default="Aggregated district-level data only; no individual company tax or customs records exposed.",
    )

    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class SuccessfulProject(Base):
    __tablename__ = "successful_projects"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    sector = Column(String(120), nullable=False, index=True)
    status_label = Column(String(32), nullable=False, default="operating")
    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_zh = Column(String(255), nullable=False)
    summary_uz = Column(Text, nullable=False)
    summary_ru = Column(Text, nullable=False)
    summary_en = Column(Text, nullable=False)
    summary_zh = Column(Text, nullable=False)
    public_disclosure_approved = Column(Boolean, nullable=False, default=False)

    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class DistrictIndicator(Base):
    __tablename__ = "district_indicators"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    indicator_key = Column(String(80), unique=True, nullable=False, index=True)
    label_uz = Column(String(255), nullable=False)
    label_ru = Column(String(255), nullable=False)
    label_en = Column(String(255), nullable=False)
    label_zh = Column(String(255), nullable=False)
    value_text = Column(String(120), nullable=False)
    unit = Column(String(64), nullable=True)
    data_source = Column(String(255), nullable=False)
    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="approved")
    is_public = Column(Boolean, nullable=False, default=True)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class EconomicSector(Base):
    __tablename__ = "economic_sectors"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    slug = Column(String(80), unique=True, nullable=False, index=True)
    display_order = Column(String(16), nullable=False, default="01")
    icon_name = Column(String(64), nullable=False, default="Layers")
    name_uz = Column(String(255), nullable=False)
    name_en = Column(String(255), nullable=False)
    name_ru = Column(String(255), nullable=False)
    overview_uz = Column(Text, nullable=False)
    overview_en = Column(Text, nullable=False)
    overview_ru = Column(Text, nullable=False)
    statistics_json = Column(JSON, nullable=True)  # list of {label_uz, label_en, label_ru, value, unit}
    chart_data_json = Column(JSON, nullable=True)  # list of {label, value}
    infrastructure_uz = Column(Text, nullable=True)
    infrastructure_en = Column(Text, nullable=True)
    infrastructure_ru = Column(Text, nullable=True)
    raw_materials_uz = Column(Text, nullable=True)
    raw_materials_en = Column(Text, nullable=True)
    raw_materials_ru = Column(Text, nullable=True)
    documents_json = Column(JSON, nullable=True)  # list of {title, filename, uploaded_at}
    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="approved", index=True)
    is_public = Column(Boolean, nullable=False, default=True, index=True)
    source_reference = Column(String(255), nullable=True)
    rejection_reason = Column(Text, nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class LeadershipQR(Base):
    __tablename__ = "leadership_qrs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    role_key = Column(String(64), unique=True, nullable=False)
    role_title_uz = Column(String(255), nullable=False)
    role_title_ru = Column(String(255), nullable=False)
    role_title_en = Column(String(255), nullable=False)
    role_title_zh = Column(String(255), nullable=False)
    official_name = Column(String(255), nullable=True)
    official_contact = Column(String(255), nullable=True)
    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    qr_slug = Column(String(64), unique=True, nullable=False, index=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    visits = relationship("QRVisitEvent", back_populates="qr_record", cascade="all, delete-orphan")


class QRVisitEvent(Base):
    __tablename__ = "qr_visit_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    qr_id = Column(String(36), ForeignKey("leadership_qrs.id"), nullable=False, index=True)
    source_slug = Column(String(64), nullable=False, index=True)
    language = Column(String(16), nullable=False, default="en")
    country = Column(String(64), nullable=False, default="Unknown", index=True)
    landing_path = Column(String(255), nullable=False, default="/")
    session_hash = Column(String(64), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    qr_record = relationship("LeadershipQR", back_populates="visits")


class InvestorInquiry(Base):
    __tablename__ = "investor_inquiries"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    reference_code = Column(String(32), unique=True, nullable=False, index=True)
    investor_name = Column(String(255), nullable=False)
    organization = Column(String(255), nullable=True)
    country = Column(String(64), nullable=True)
    email = Column(String(255), nullable=False, index=True)
    phone = Column(String(64), nullable=True)
    preferred_language = Column(String(16), nullable=False, default="en")
    investment_amount_usd = Column(Float, nullable=True)
    sector_interest = Column(String(120), nullable=True)
    target_entity_type = Column(String(64), nullable=True)
    target_entity_id = Column(String(36), nullable=True)
    qr_source_slug = Column(String(64), nullable=True, index=True)
    message = Column(Text, nullable=False)
    attachment_path = Column(String(500), nullable=True)
    attachment_original_name = Column(String(255), nullable=True)
    status = Column(String(32), nullable=False, default="new", index=True)
    assigned_to_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    internal_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    histories = relationship("InquiryHistory", back_populates="inquiry", cascade="all, delete-orphan")


class InquiryHistory(Base):
    __tablename__ = "inquiry_histories"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    inquiry_id = Column(String(36), ForeignKey("investor_inquiries.id"), nullable=False, index=True)
    actor_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    actor_name = Column(String(255), nullable=False)
    old_status = Column(String(32), nullable=True)
    new_status = Column(String(32), nullable=False)
    note = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    inquiry = relationship("InvestorInquiry", back_populates="histories")


class PageVisitAnalytics(Base):
    __tablename__ = "page_visit_analytics"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    path = Column(String(255), nullable=False, index=True)
    language = Column(String(16), nullable=False, default="en")
    country = Column(String(64), nullable=False, default="Unknown", index=True)
    traffic_source = Column(String(32), nullable=False, default="direct", index=True)
    qr_source_slug = Column(String(64), nullable=True, index=True)
    session_hash = Column(String(64), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)


class ProjectViewEvent(Base):
    __tablename__ = "project_views"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    opportunity_id = Column(String(36), ForeignKey("investment_opportunities.id"), nullable=False, index=True)
    language = Column(String(16), nullable=False, default="en")
    country = Column(String(64), nullable=False, default="Unknown")
    qr_source_slug = Column(String(64), nullable=True)
    session_hash = Column(String(64), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)


class AIConsultationLog(Base):
    __tablename__ = "ai_consultation_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    normalized_question = Column(String(255), nullable=False, index=True)
    question_preview = Column(String(255), nullable=False)
    language = Column(String(16), nullable=False, default="en", index=True)
    detected_sector = Column(String(120), nullable=True, index=True)
    requested_resource = Column(String(120), nullable=True, index=True)
    has_verified_answer = Column(Boolean, nullable=False, default=False, index=True)
    provider_name = Column(String(64), nullable=False, default="none")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)


class EntityRevisionHistory(Base):
    __tablename__ = "entity_revision_histories"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    entity_type = Column(String(64), nullable=False, index=True)
    entity_id = Column(String(36), nullable=False, index=True)
    actor_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    actor_email = Column(String(255), nullable=False)
    action = Column(String(64), nullable=False)
    snapshot_summary = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    user_email = Column(String(255), nullable=False)
    user_role = Column(String(32), nullable=False)
    action = Column(String(64), nullable=False, index=True)
    entity_type = Column(String(64), nullable=False, index=True)
    entity_id = Column(String(36), nullable=True)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)


class EconomicTimeSeries(Base):
    __tablename__ = "economic_time_series"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    domain = Column(String(64), nullable=False, index=True)  # economy_gdp | investment_dynamics | export_import | industrial_output | demography_population | demography_structure
    metric_key = Column(String(80), nullable=False, index=True)
    year = Column(Integer, nullable=False, index=True)
    period_label = Column(String(64), nullable=True)
    title_uz = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    value = Column(Float, nullable=False)
    secondary_value = Column(Float, nullable=True)
    secondary_label_uz = Column(String(120), nullable=True)
    secondary_label_en = Column(String(120), nullable=True)
    secondary_label_ru = Column(String(120), nullable=True)
    unit = Column(String(64), nullable=False)
    data_source = Column(String(255), nullable=False)
    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    rejection_reason = Column(Text, nullable=True)
    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class TerritoryProfile(Base):
    __tablename__ = "territory_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    code = Column(String(64), unique=True, nullable=False, index=True)
    territory_type = Column(String(64), nullable=False, default="mahalla", index=True)  # mahalla | industrial_zone | agro_cluster
    year = Column(Integer, nullable=False, default=2026)
    name_uz = Column(String(255), nullable=False)
    name_en = Column(String(255), nullable=False)
    name_ru = Column(String(255), nullable=False)
    population_count = Column(Integer, nullable=True)
    area_hectares = Column(Float, nullable=True)
    unit = Column(String(64), nullable=False, default="residents / ha")
    specialization_uz = Column(Text, nullable=False)
    specialization_en = Column(Text, nullable=False)
    specialization_ru = Column(Text, nullable=False)
    infrastructure_summary = Column(Text, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    data_source = Column(String(255), nullable=False)
    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    rejection_reason = Column(Text, nullable=True)
    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class DistrictEnterprise(Base):
    __tablename__ = "district_enterprises"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    name = Column(String(255), nullable=False)
    sector = Column(String(120), nullable=False, index=True)
    year = Column(Integer, nullable=False, default=2026)
    activity_uz = Column(Text, nullable=False)
    activity_en = Column(Text, nullable=False)
    activity_ru = Column(Text, nullable=False)
    mahalla = Column(String(255), nullable=True)
    capacity_value = Column(String(120), nullable=True)
    unit = Column(String(64), nullable=False, default="units / year")
    employees_range = Column(String(64), nullable=True)
    public_disclosure_approved = Column(Boolean, nullable=False, default=False)
    data_source = Column(String(255), nullable=False)
    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    rejection_reason = Column(Text, nullable=True)
    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class Strategy2030Target(Base):
    __tablename__ = "strategy_2030_targets"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    district_name = Column(String(120), nullable=False, default="Mirzaobod District, Sirdaryo Region")
    pillar_uz = Column(String(255), nullable=False)
    pillar_en = Column(String(255), nullable=False)
    pillar_ru = Column(String(255), nullable=False)
    target_name_uz = Column(String(255), nullable=False)
    target_name_en = Column(String(255), nullable=False)
    target_name_ru = Column(String(255), nullable=False)
    year = Column(Integer, nullable=False, default=2030, index=True)
    baseline_year = Column(Integer, nullable=True)
    baseline_value = Column(Float, nullable=True)
    target_value = Column(Float, nullable=True)
    current_value = Column(Float, nullable=True)
    unit = Column(String(64), nullable=False)
    data_source = Column(String(255), nullable=False)
    verification_status = Column(String(32), nullable=False, default="pending_verification")
    approval_status = Column(String(32), nullable=False, default="draft", index=True)
    is_public = Column(Boolean, nullable=False, default=False, index=True)
    rejection_reason = Column(Text, nullable=True)
    responsible_employee_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    approved_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
