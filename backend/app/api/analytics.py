import hashlib
from fastapi import APIRouter, Depends, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.public_data import extract_verified_country
from app.core.database import get_db
from app.core.security import require_staff
from app.models.models import (
    DistrictResource,
    IncentiveProgram,
    InvestmentOpportunity,
    InvestorInquiry,
    LandPlot,
    LeadershipQR,
    LocalDemandRecord,
    PageVisitAnalytics,
    QRVisitEvent,
    SuccessfulProject,
    User,
    VacantBuilding,
)
from app.schemas.schemas import VisitTrackIn


router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.post("/track-visit")
def track_page_visit(payload: VisitTrackIn, request: Request, db: Session = Depends(get_db)):
    session_hash = (
        hashlib.sha256(payload.session_token.encode("utf-8")).hexdigest()[:16]
        if payload.session_token
        else None
    )
    traffic_source = payload.traffic_source or ("qr" if payload.qr_source_slug else "direct")
    visit = PageVisitAnalytics(
        path=payload.path[:255],
        language=payload.language,
        country=extract_verified_country(request),
        traffic_source=traffic_source,
        qr_source_slug=payload.qr_source_slug,
        session_hash=session_hash,
    )
    db.add(visit)
    db.commit()
    return {"recorded": True}


@router.get("/summary")
def get_analytics_summary(
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    total_visits = db.query(PageVisitAnalytics).count()
    total_qr_scans = db.query(QRVisitEvent).count()
    total_inquiries = db.query(InvestorInquiry).count()

    lang_visit_rows = (
        db.query(PageVisitAnalytics.language, func.count(PageVisitAnalytics.id))
        .group_by(PageVisitAnalytics.language)
        .all()
    )
    top_paths_rows = (
        db.query(PageVisitAnalytics.path, func.count(PageVisitAnalytics.id))
        .group_by(PageVisitAnalytics.path)
        .order_by(func.count(PageVisitAnalytics.id).desc())
        .limit(8)
        .all()
    )
    inquiry_status_rows = (
        db.query(InvestorInquiry.status, func.count(InvestorInquiry.id))
        .group_by(InvestorInquiry.status)
        .all()
    )
    inquiry_sector_rows = (
        db.query(InvestorInquiry.sector_interest, func.count(InvestorInquiry.id))
        .group_by(InvestorInquiry.sector_interest)
        .all()
    )

    qrs = db.query(LeadershipQR).all()
    qr_summary = []
    for qr in qrs:
        scans = db.query(QRVisitEvent).filter(QRVisitEvent.qr_id == qr.id).count()
        inquiries = (
            db.query(InvestorInquiry)
            .filter(InvestorInquiry.qr_source_slug == qr.qr_slug)
            .count()
        )
        qr_summary.append(
            {
                "role_key": qr.role_key,
                "role_title_en": qr.role_title_en,
                "qr_slug": qr.qr_slug,
                "scans": scans,
                "inquiries": inquiries,
            }
        )

    models_for_queue = [
        ("opportunities", InvestmentOpportunity),
        ("land-plots", LandPlot),
        ("buildings", VacantBuilding),
        ("resources", DistrictResource),
        ("incentives", IncentiveProgram),
        ("local-demand", LocalDemandRecord),
        ("successful-projects", SuccessfulProject),
    ]
    approval_queue = []
    for key, model in models_for_queue:
        approval_queue.append(
            {
                "module": key,
                "draft": db.query(model).filter(model.approval_status == "draft").count(),
                "pending_approval": db.query(model).filter(model.approval_status == "pending_approval").count(),
                "approved": db.query(model).filter(model.approval_status == "approved").count(),
                "rejected": db.query(model).filter(model.approval_status == "rejected").count(),
            }
        )

    return {
        "privacy_notice": "Privacy-conscious analytics: raw IP addresses are not stored; only anonymized session hashes and aggregated counters are tracked.",
        "totals": {
            "page_visits": total_visits,
            "qr_scans": total_qr_scans,
            "inquiries": total_inquiries,
        },
        "visits_by_language": [{"language": l, "count": c} for l, c in lang_visit_rows],
        "top_paths": [{"path": p, "count": c} for p, c in top_paths_rows],
        "inquiries_by_status": [{"status": s, "count": c} for s, c in inquiry_status_rows],
        "inquiries_by_sector": [
            {"sector": s or "Unspecified", "count": c} for s, c in inquiry_sector_rows
        ],
        "qr_performance": qr_summary,
        "approval_queue": approval_queue,
    }
