from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_staff
from app.models.models import (
    AIConsultationLog,
    InvestmentOpportunity,
    InvestorInquiry,
    LeadershipQR,
    PageVisitAnalytics,
    ProjectViewEvent,
    QRVisitEvent,
    User,
)
from app.services.qr_service import build_qr_target_url


router = APIRouter(prefix="/api/admin", tags=["Admin Analytics"])


def _parse_date_bounds(
    start_date: Optional[str], end_date: Optional[str]
) -> Tuple[Optional[datetime], Optional[datetime]]:
    start_dt = None
    end_dt = None
    try:
        if start_date:
            start_dt = datetime.fromisoformat(start_date).replace(
                hour=0, minute=0, second=0, microsecond=0, tzinfo=timezone.utc
            )
        if end_date:
            end_dt = datetime.fromisoformat(end_date).replace(
                hour=23, minute=59, second=59, microsecond=999999, tzinfo=timezone.utc
            )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=f"Invalid date format (use YYYY-MM-DD): {exc}")
    return start_dt, end_dt


def _apply_date_filter(query, col, start_dt: Optional[datetime], end_dt: Optional[datetime]):
    if start_dt is not None:
        query = query.filter(col >= start_dt)
    if end_dt is not None:
        query = query.filter(col <= end_dt)
    return query


@router.get("/dashboard")
def get_admin_dashboard(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    start_dt, end_dt = _parse_date_bounds(start_date, end_date)
    now = datetime.now(timezone.utc)
    day_ago = now - timedelta(days=1)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    visits_q = _apply_date_filter(db.query(PageVisitAnalytics), PageVisitAnalytics.created_at, start_dt, end_dt)
    total_visits = visits_q.count()
    daily_visits = db.query(PageVisitAnalytics).filter(PageVisitAnalytics.created_at >= day_ago).count()
    weekly_visits = db.query(PageVisitAnalytics).filter(PageVisitAnalytics.created_at >= week_ago).count()
    monthly_visits = db.query(PageVisitAnalytics).filter(PageVisitAnalytics.created_at >= month_ago).count()

    # Daily visit trend
    visit_rows = visits_q.order_by(PageVisitAnalytics.created_at.asc()).all()
    daily_map: Dict[str, int] = {}
    for v in visit_rows:
        day_key = v.created_at.strftime("%Y-%m-%d") if v.created_at else "unknown"
        daily_map[day_key] = daily_map.get(day_key, 0) + 1
    visit_trends = [{"date": k, "visits": val} for k, val in sorted(daily_map.items())]

    # Projects
    total_projects = db.query(InvestmentOpportunity).count()
    approved_projects = (
        db.query(InvestmentOpportunity)
        .filter(
            InvestmentOpportunity.approval_status == "approved",
            InvestmentOpportunity.is_archived.is_(False),
        )
        .count()
    )
    pending_projects = (
        db.query(InvestmentOpportunity)
        .filter(InvestmentOpportunity.approval_status == "pending_approval")
        .count()
    )

    # Most viewed projects
    pv_q = _apply_date_filter(
        db.query(
            ProjectViewEvent.opportunity_id,
            func.count(ProjectViewEvent.id).label("views"),
        ),
        ProjectViewEvent.created_at,
        start_dt,
        end_dt,
    )
    pv_grouped = pv_q.group_by(ProjectViewEvent.opportunity_id).order_by(func.count(ProjectViewEvent.id).desc()).limit(6).all()
    most_viewed_projects = []
    for opp_id, views_count in pv_grouped:
        opp = db.query(InvestmentOpportunity).filter(InvestmentOpportunity.id == opp_id).first()
        if opp:
            most_viewed_projects.append(
                {
                    "id": opp.id,
                    "title": opp.title_en,
                    "sector": opp.sector,
                    "views": views_count,
                    "verification_status": opp.verification_status,
                }
            )

    # Inquiries
    inq_q = _apply_date_filter(db.query(InvestorInquiry), InvestorInquiry.created_at, start_dt, end_dt)
    total_inquiries = inq_q.count()
    new_inquiries = inq_q.filter(InvestorInquiry.status == "new").count()
    pending_inquiries = inq_q.filter(
        InvestorInquiry.status.in_(["under_review", "assigned", "response_sent"])
    ).count()
    completed_inquiries = inq_q.filter(InvestorInquiry.status == "completed").count()
    rejected_inquiries = inq_q.filter(InvestorInquiry.status == "rejected").count()

    # AI Conversations & Popular Questions
    ai_q = _apply_date_filter(db.query(AIConsultationLog), AIConsultationLog.created_at, start_dt, end_dt)
    total_ai_conversations = ai_q.count()
    pop_ai_rows = (
        ai_q.with_entities(
            AIConsultationLog.normalized_question,
            func.count(AIConsultationLog.id).label("cnt"),
            func.max(AIConsultationLog.language).label("lang"),
            func.max(AIConsultationLog.question_preview).label("preview"),
        )
        .group_by(AIConsultationLog.normalized_question)
        .order_by(func.count(AIConsultationLog.id).desc())
        .limit(6)
        .all()
    )
    popular_ai_questions = [
        {"question": r.preview, "count": r.cnt, "language": r.lang}
        for r in pop_ai_rows
    ]

    return {
        "visits": {
            "total": total_visits,
            "daily": daily_visits,
            "weekly": weekly_visits,
            "monthly": monthly_visits,
            "trends": visit_trends,
        },
        "projects": {
            "total": total_projects,
            "approved_public": approved_projects,
            "pending_approval": pending_projects,
            "most_viewed": most_viewed_projects,
        },
        "inquiries": {
            "total": total_inquiries,
            "new": new_inquiries,
            "pending": pending_inquiries,
            "completed": completed_inquiries,
            "rejected": rejected_inquiries,
        },
        "ai": {
            "total_conversations": total_ai_conversations,
            "popular_questions": popular_ai_questions,
        },
    }


@router.get("/qr-analytics")
def get_qr_analytics(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    qr_slug: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    start_dt, end_dt = _parse_date_bounds(start_date, end_date)
    qrs = db.query(LeadershipQR).order_by(LeadershipQR.created_at.asc()).all()

    qr_cards: List[Dict[str, Any]] = []
    trend_map: Dict[str, Dict[str, Any]] = {}

    for qr in qrs:
        if qr_slug and qr.qr_slug != qr_slug:
            continue

        vq = _apply_date_filter(
            db.query(QRVisitEvent).filter(QRVisitEvent.qr_id == qr.id),
            QRVisitEvent.created_at,
            start_dt,
            end_dt,
        )
        visits = vq.all()
        unique_hashes = {v.session_hash for v in visits if v.session_hash}

        lang_counts: Dict[str, int] = {}
        country_counts: Dict[str, int] = {}
        for v in visits:
            lang_counts[v.language] = lang_counts.get(v.language, 0) + 1
            c_label = v.country if v.country and v.country != "Unknown" else "Unknown (Not Available)"
            country_counts[c_label] = country_counts.get(c_label, 0) + 1

            d_key = v.created_at.strftime("%Y-%m-%d") if v.created_at else "unknown"
            bucket = trend_map.setdefault(d_key, {"date": d_key})
            bucket[qr.qr_slug] = bucket.get(qr.qr_slug, 0) + 1

        iq = _apply_date_filter(
            db.query(InvestorInquiry).filter(InvestorInquiry.qr_source_slug == qr.qr_slug),
            InvestorInquiry.created_at,
            start_dt,
            end_dt,
        )

        qr_cards.append(
            {
                "id": qr.id,
                "role_key": qr.role_key,
                "role_title_uz": qr.role_title_uz,
                "role_title_ru": qr.role_title_ru,
                "role_title_en": qr.role_title_en,
                "role_title_zh": qr.role_title_zh,
                "official_name": qr.official_name,
                "official_contact": qr.official_contact,
                "responsible_employee_id": qr.responsible_employee_id,
                "qr_slug": qr.qr_slug,
                "target_url": build_qr_target_url(qr.qr_slug),
                "is_active": qr.is_active,
                "total_visits": len(visits),
                "unique_measurable_visits": len(unique_hashes),
                "inquiries_count": iq.count(),
                "language_breakdown": lang_counts,
                "country_breakdown": country_counts,
            }
        )

    return {
        "qrs": qr_cards,
        "performance_over_time": [trend_map[k] for k in sorted(trend_map.keys())],
        "data_integrity_note": "Countries are recorded strictly from verified proxy headers when present; otherwise marked 'Unknown (Not Available)'.",
    }


@router.get("/project-views")
def get_project_view_analytics(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    sector: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    start_dt, end_dt = _parse_date_bounds(start_date, end_date)
    opps_q = db.query(InvestmentOpportunity)
    if sector:
        opps_q = opps_q.filter(InvestmentOpportunity.sector == sector)
    opps = opps_q.all()

    rows = []
    trend_map: Dict[str, int] = {}

    for opp in opps:
        vq = _apply_date_filter(
            db.query(ProjectViewEvent).filter(ProjectViewEvent.opportunity_id == opp.id),
            ProjectViewEvent.created_at,
            start_dt,
            end_dt,
        )
        events = vq.all()
        unique_viewers = len({e.session_hash for e in events if e.session_hash})
        inquiries_cnt = (
            db.query(InvestorInquiry)
            .filter(
                InvestorInquiry.target_entity_type == "opportunity",
                InvestorInquiry.target_entity_id == opp.id,
            )
            .count()
        )
        for e in events:
            dk = e.created_at.strftime("%Y-%m-%d") if e.created_at else "unknown"
            trend_map[dk] = trend_map.get(dk, 0) + 1

        engagement_rate = round((inquiries_cnt / len(events)) * 100, 1) if events else 0.0
        rows.append(
            {
                "id": opp.id,
                "title": opp.title_en,
                "sector": opp.sector,
                "approval_status": opp.approval_status,
                "views": len(events),
                "unique_viewers": unique_viewers,
                "inquiries": inquiries_cnt,
                "engagement_rate_pct": engagement_rate,
            }
        )

    rows.sort(key=lambda r: r["views"], reverse=True)
    return {
        "projects": rows,
        "view_trends": [{"date": k, "views": v} for k, v in sorted(trend_map.items())],
    }


@router.get("/geography-language")
def get_geography_and_language_analytics(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    start_dt, end_dt = _parse_date_bounds(start_date, end_date)
    visits = _apply_date_filter(
        db.query(PageVisitAnalytics), PageVisitAnalytics.created_at, start_dt, end_dt
    ).all()

    country_map: Dict[str, int] = {}
    lang_map: Dict[str, int] = {"uz": 0, "en": 0, "ru": 0}
    source_map: Dict[str, int] = {}
    period_map: Dict[str, int] = {}

    known_country_visits = 0
    unknown_country_visits = 0

    for v in visits:
        is_known = bool(v.country and v.country != "Unknown")
        c_label = v.country if is_known else "Unknown (Not Collected)"
        if is_known:
            known_country_visits += 1
        else:
            unknown_country_visits += 1

        country_map[c_label] = country_map.get(c_label, 0) + 1
        lang_map[v.language] = lang_map.get(v.language, 0) + 1
        src = v.traffic_source or ("qr" if v.qr_source_slug else "direct")
        source_map[src] = source_map.get(src, 0) + 1
        dk = v.created_at.strftime("%Y-%m-%d") if v.created_at else "unknown"
        period_map[dk] = period_map.get(dk, 0) + 1

    # Also aggregate explicitly submitted inquiry countries
    inquiries = _apply_date_filter(
        db.query(InvestorInquiry), InvestorInquiry.created_at, start_dt, end_dt
    ).all()
    inquiry_countries: Dict[str, int] = {}
    for inq in inquiries:
        c = inq.country.strip() if inq.country and inq.country.strip() else "Not Provided"
        inquiry_countries[c] = inquiry_countries.get(c, 0) + 1

    return {
        "total_visits": len(visits),
        "known_country_visits": known_country_visits,
        "unknown_country_visits": unknown_country_visits,
        "by_country": [{"country": k, "visits": val} for k, val in sorted(country_map.items(), key=lambda x: -x[1])],
        "by_language": [{"language": k, "visits": val} for k, val in lang_map.items()],
        "by_traffic_source": [{"source": k, "visits": val} for k, val in source_map.items()],
        "visit_periods": [{"date": k, "visits": val} for k, val in sorted(period_map.items())],
        "inquiry_countries": [{"country": k, "inquiries": val} for k, val in inquiry_countries.items()],
        "transparency_note": "Actual collected country data (from trusted headers or investor-submitted forms) is strictly separated from Unknown / Not Collected traffic.",
    }


@router.get("/ai-analytics")
def get_ai_question_analytics(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    start_dt, end_dt = _parse_date_bounds(start_date, end_date)
    logs = _apply_date_filter(
        db.query(AIConsultationLog), AIConsultationLog.created_at, start_dt, end_dt
    ).all()

    question_counts: Dict[str, Dict[str, Any]] = {}
    sector_counts: Dict[str, int] = {}
    resource_counts: Dict[str, int] = {}
    unanswered_map: Dict[str, int] = {}
    lang_counts: Dict[str, int] = {"uz": 0, "en": 0, "ru": 0}
    trend_map: Dict[str, int] = {}

    for log in logs:
        q_item = question_counts.setdefault(
            log.normalized_question,
            {
                "question": log.question_preview,
                "count": 0,
                "language": log.language,
                "has_verified_answer": log.has_verified_answer,
            },
        )
        q_item["count"] += 1

        if log.detected_sector:
            sector_counts[log.detected_sector] = sector_counts.get(log.detected_sector, 0) + 1
        if log.requested_resource:
            resource_counts[log.requested_resource] = resource_counts.get(log.requested_resource, 0) + 1
        if not log.has_verified_answer:
            unanswered_map[log.question_preview] = unanswered_map.get(log.question_preview, 0) + 1

        lang_counts[log.language] = lang_counts.get(log.language, 0) + 1
        dk = log.created_at.strftime("%Y-%m-%d") if log.created_at else "unknown"
        trend_map[dk] = trend_map.get(dk, 0) + 1

    top_questions = sorted(question_counts.values(), key=lambda x: -x["count"])[:15]
    unanswered_questions = [
        {"question": k, "count": v}
        for k, v in sorted(unanswered_map.items(), key=lambda x: -x[1])[:15]
    ]

    return {
        "total_conversations": len(logs),
        "verified_answered_count": sum(1 for l in logs if l.has_verified_answer),
        "unanswered_or_gap_count": sum(1 for l in logs if not l.has_verified_answer),
        "top_questions": top_questions,
        "popular_sectors": [{"sector": k, "count": v} for k, v in sorted(sector_counts.items(), key=lambda x: -x[1])],
        "requested_resources": [{"resource": k, "count": v} for k, v in sorted(resource_counts.items(), key=lambda x: -x[1])],
        "questions_without_verified_answers": unanswered_questions,
        "by_language": [{"language": k, "count": v} for k, v in lang_counts.items()],
        "trends": [{"date": k, "conversations": v} for k, v in sorted(trend_map.items())],
        "privacy_note": "Aggregated AI analytics only; personal user identities are not logged.",
    }
