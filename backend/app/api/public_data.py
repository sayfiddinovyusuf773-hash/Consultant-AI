import hashlib
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import (
    DistrictIndicator,
    DistrictResource,
    EconomicSector,
    IncentiveProgram,
    InvestmentOpportunity,
    LandPlot,
    LocalDemandRecord,
    ProjectViewEvent,
    SuccessfulProject,
    VacantBuilding,
)
from app.schemas.schemas import ProjectViewTrackIn
from app.services.ai_consultant import get_ai_provider


router = APIRouter(prefix="/api/public", tags=["Public Mirzaobod Data"])


def extract_verified_country(request: Request) -> str:
    """Only use country headers injected by a trusted proxy/CDN; never fabricate."""
    for header in ("cf-ipcountry", "x-country-code", "x-vercel-ip-country"):
        val = request.headers.get(header)
        if val and val.strip() and val.strip().upper() not in {"XX", "T1", "UNKNOWN"}:
            return val.strip().upper()[:64]
    return "Unknown"


def _serialize_model(obj: Any) -> Dict[str, Any]:
    return {col.name: getattr(obj, col.name) for col in obj.__table__.columns}


@router.get("/economy-dashboard")
def get_economy_dashboard(db: Session = Depends(get_db)):
    """Returns Mirzaobod District central economy dashboard strictly from verified DB records."""
    indicators = db.query(DistrictIndicator).filter(DistrictIndicator.is_public.is_(True)).all()
    ind_by_key = {i.indicator_key: i for i in indicators}

    sectors = (
        db.query(EconomicSector)
        .filter(EconomicSector.approval_status == "approved", EconomicSector.is_public.is_(True))
        .all()
    )
    sec_by_slug = {s.slug: s for s in sectors}

    opps = (
        db.query(InvestmentOpportunity)
        .filter(
            InvestmentOpportunity.approval_status == "approved",
            InvestmentOpportunity.is_public.is_(True),
            InvestmentOpportunity.is_archived.is_(False),
        )
        .all()
    )

    def build_pillar(key: str, slug: str, sub_slugs: list[str], color: str):
        sec = sec_by_slug.get(slug)
        matching_opps = [o for o in opps if sec and sec.slug.split("-")[0] in o.sector.lower()]
        stats = (sec.statistics_json or []) if sec else []
        primary_stat = stats[0] if stats else None
        has_verified = bool(primary_stat and sec and sec.verification_status == "verified")
        numeric_share = None
        if sec and sec.chart_data_json:
            total_chart = sum(float(c.get("value", 0) or 0) for c in sec.chart_data_json)
            if total_chart > 0:
                numeric_share = total_chart

        sub_items = []
        for ss in sub_slugs:
            sub_sec = sec_by_slug.get(ss)
            if sub_sec:
                sub_items.append(
                    {
                        "slug": sub_sec.slug,
                        "name_uz": sub_sec.name_uz,
                        "name_en": sub_sec.name_en,
                        "name_ru": sub_sec.name_ru,
                    }
                )

        return {
            "key": key,
            "slug": slug,
            "color": color,
            "name_uz": sec.name_uz if sec else key,
            "name_en": sec.name_en if sec else key,
            "name_ru": sec.name_ru if sec else key,
            "overview_uz": sec.overview_uz if sec else "",
            "overview_en": sec.overview_en if sec else "",
            "overview_ru": sec.overview_ru if sec else "",
            "has_verified_data": has_verified,
            "verification_status": sec.verification_status if sec else "pending_verification",
            "primary_value": primary_stat.get("value") if primary_stat else None,
            "primary_unit": primary_stat.get("unit") if primary_stat else None,
            "chart_weight": numeric_share,
            "opportunities_count": len(matching_opps),
            "sub_sectors": sub_items,
        }

    pillars = [
        build_pillar("construction", "construction-materials", ["construction-materials"], "#06b6d4"),
        build_pillar(
            "agriculture",
            "agriculture",
            ["fruit-vegetable-processing", "livestock", "fisheries"],
            "#10b981",
        ),
        build_pillar(
            "services",
            "tourism-services",
            ["logistics-transport", "education-hr", "it-digital"],
            "#ec4899",
        ),
        build_pillar(
            "industry",
            "industry-manufacturing",
            ["energy-renewables", "construction-materials"],
            "#f59e0b",
        ),
    ]

    agro_ind = ind_by_key.get("annual_agro_output")
    center_verified = bool(agro_ind and agro_ind.verification_status == "verified")

    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "center_metric": {
            "has_verified_data": center_verified,
            "value_text": agro_ind.value_text if center_verified and agro_ind else None,
            "unit": agro_ind.unit if center_verified and agro_ind else None,
            "approved_opportunities_total": len(opps),
            "approved_sectors_total": len(sectors),
        },
        "pillars": pillars,
    }


@router.get("/overview")
def get_public_overview(db: Session = Depends(get_db)):
    opp_count = (
        db.query(InvestmentOpportunity)
        .filter(
            InvestmentOpportunity.approval_status == "approved",
            InvestmentOpportunity.is_public.is_(True),
            InvestmentOpportunity.is_archived.is_(False),
        )
        .count()
    )
    land_count = (
        db.query(LandPlot)
        .filter(LandPlot.approval_status == "approved", LandPlot.is_public.is_(True))
        .count()
    )
    building_count = (
        db.query(VacantBuilding)
        .filter(VacantBuilding.approval_status == "approved", VacantBuilding.is_public.is_(True))
        .count()
    )
    resource_count = (
        db.query(DistrictResource)
        .filter(DistrictResource.approval_status == "approved", DistrictResource.is_public.is_(True))
        .count()
    )
    incentive_count = (
        db.query(IncentiveProgram)
        .filter(IncentiveProgram.approval_status == "approved", IncentiveProgram.is_public.is_(True))
        .count()
    )
    demand_count = (
        db.query(LocalDemandRecord)
        .filter(LocalDemandRecord.approval_status == "approved", LocalDemandRecord.is_public.is_(True))
        .count()
    )
    successful_count = (
        db.query(SuccessfulProject)
        .filter(
            SuccessfulProject.approval_status == "approved",
            SuccessfulProject.is_public.is_(True),
            SuccessfulProject.public_disclosure_approved.is_(True),
        )
        .count()
    )

    indicators = [
        _serialize_model(ind)
        for ind in db.query(DistrictIndicator)
        .filter(DistrictIndicator.is_public.is_(True))
        .order_by(DistrictIndicator.indicator_key.asc())
        .all()
    ]

    approved_opps = (
        db.query(InvestmentOpportunity)
        .filter(
            InvestmentOpportunity.approval_status == "approved",
            InvestmentOpportunity.is_public.is_(True),
            InvestmentOpportunity.is_archived.is_(False),
        )
        .all()
    )
    sector_map: Dict[str, Dict[str, Any]] = {}
    for o in approved_opps:
        entry = sector_map.setdefault(
            o.sector, {"sector": o.sector, "count": 0, "total_estimated_usd": 0.0}
        )
        entry["count"] += 1
        if o.estimated_investment_usd:
            entry["total_estimated_usd"] += float(o.estimated_investment_usd)

    provider = get_ai_provider()

    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region, Republic of Uzbekistan",
        "map_center": {"lat": 40.4844, "lng": 68.7072},
        "verified_counts": {
            "opportunities": opp_count,
            "land_plots": land_count,
            "vacant_buildings": building_count,
            "resources": resource_count,
            "incentives": incentive_count,
            "local_demand": demand_count,
            "successful_projects": successful_count,
        },
        "indicators": indicators,
        "sector_breakdown": list(sector_map.values()),
        "ai_provider_configured": provider.is_configured(),
        "ai_provider_name": provider.name,
    }


@router.get("/opportunities")
def list_public_opportunities(
    sector: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(InvestmentOpportunity).filter(
        InvestmentOpportunity.approval_status == "approved",
        InvestmentOpportunity.is_public.is_(True),
        InvestmentOpportunity.is_archived.is_(False),
    )
    if sector:
        q = q.filter(InvestmentOpportunity.sector == sector)
    items = q.order_by(InvestmentOpportunity.created_at.desc()).all()
    if search:
        s = search.lower().strip()
        items = [
            o
            for o in items
            if s in f"{o.title_uz} {o.title_ru} {o.title_en} {o.title_zh} {o.sector} {o.description_en}".lower()
        ]
    return [_serialize_model(i) for i in items]


@router.post("/opportunities/{opportunity_id}/view")
def record_opportunity_view(
    opportunity_id: str,
    payload: ProjectViewTrackIn,
    request: Request,
    db: Session = Depends(get_db),
):
    opp = (
        db.query(InvestmentOpportunity)
        .filter(
            InvestmentOpportunity.id == opportunity_id,
            InvestmentOpportunity.approval_status == "approved",
            InvestmentOpportunity.is_public.is_(True),
            InvestmentOpportunity.is_archived.is_(False),
        )
        .first()
    )
    if not opp:
        raise HTTPException(status_code=404, detail="Approved opportunity not found")

    session_hash = (
        hashlib.sha256(payload.session_token.encode("utf-8")).hexdigest()[:16]
        if payload.session_token
        else None
    )
    evt = ProjectViewEvent(
        opportunity_id=opp.id,
        language=payload.language,
        country=extract_verified_country(request),
        qr_source_slug=payload.qr_source_slug,
        session_hash=session_hash,
    )
    db.add(evt)
    db.commit()
    return {"recorded": True, "opportunity_id": opp.id}


@router.get("/land-plots")
def list_public_land_plots(
    zoning: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(LandPlot).filter(
        LandPlot.approval_status == "approved",
        LandPlot.is_public.is_(True),
    )
    if zoning:
        q = q.filter(LandPlot.zoning_type == zoning)
    rows = []
    for item in q.order_by(LandPlot.created_at.desc()).all():
        d = _serialize_model(item)
        # Never display unverified properties as available
        if item.verification_status != "verified" and d.get("availability_status") == "available":
            d["availability_status"] = "pending_verification"
        rows.append(d)
    return rows


@router.get("/buildings")
def list_public_buildings(db: Session = Depends(get_db)):
    items = (
        db.query(VacantBuilding)
        .filter(VacantBuilding.approval_status == "approved", VacantBuilding.is_public.is_(True))
        .order_by(VacantBuilding.created_at.desc())
        .all()
    )
    rows = []
    for item in items:
        d = _serialize_model(item)
        if item.verification_status != "verified" and d.get("availability_status") == "available":
            d["availability_status"] = "pending_verification"
        rows.append(d)
    return rows


@router.get("/resources")
def list_public_resources(
    category: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(DistrictResource).filter(
        DistrictResource.approval_status == "approved",
        DistrictResource.is_public.is_(True),
    )
    if category:
        q = q.filter(DistrictResource.category == category)
    return [_serialize_model(i) for i in q.order_by(DistrictResource.created_at.desc()).all()]


@router.get("/incentives")
def list_public_incentives(
    category: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(IncentiveProgram).filter(
        IncentiveProgram.approval_status == "approved",
        IncentiveProgram.is_public.is_(True),
    )
    if category:
        q = q.filter(IncentiveProgram.category == category)
    return [_serialize_model(i) for i in q.order_by(IncentiveProgram.created_at.desc()).all()]


@router.get("/local-demand")
def list_public_local_demand(
    demand_type: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(LocalDemandRecord).filter(
        LocalDemandRecord.approval_status == "approved",
        LocalDemandRecord.is_public.is_(True),
    )
    if demand_type:
        q = q.filter(LocalDemandRecord.demand_type == demand_type)
    return [_serialize_model(i) for i in q.order_by(LocalDemandRecord.created_at.desc()).all()]


@router.get("/successful-projects")
def list_public_successful_projects(db: Session = Depends(get_db)):
    items = (
        db.query(SuccessfulProject)
        .filter(
            SuccessfulProject.approval_status == "approved",
            SuccessfulProject.is_public.is_(True),
            SuccessfulProject.public_disclosure_approved.is_(True),
        )
        .order_by(SuccessfulProject.created_at.desc())
        .all()
    )
    return [_serialize_model(i) for i in items]


@router.get("/indicators")
def list_public_indicators(db: Session = Depends(get_db)):
    items = (
        db.query(DistrictIndicator)
        .filter(DistrictIndicator.is_public.is_(True))
        .order_by(DistrictIndicator.indicator_key.asc())
        .all()
    )
    return [_serialize_model(i) for i in items]
