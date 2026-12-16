import hashlib
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.public_data import extract_verified_country
from app.core.audit import log_audit_event
from app.core.database import get_db
from app.core.security import require_admin, require_staff
from app.models.models import InvestorInquiry, LeadershipQR, QRVisitEvent, User
from app.schemas.schemas import LeadershipQRUpdateIn, QRTrackIn
from app.services.qr_service import build_qr_target_url, generate_qr_png_bytes


router = APIRouter(prefix="/api/qr", tags=["Leadership QR System"])


@router.post("/track")
def track_qr_visit(payload: QRTrackIn, request: Request, db: Session = Depends(get_db)):
    qr = (
        db.query(LeadershipQR)
        .filter(LeadershipQR.qr_slug == payload.qr_slug, LeadershipQR.is_active.is_(True))
        .first()
    )
    if not qr:
        raise HTTPException(status_code=404, detail="QR source not found or inactive")

    session_hash = (
        hashlib.sha256(payload.session_token.encode("utf-8")).hexdigest()[:16]
        if payload.session_token
        else None
    )
    evt = QRVisitEvent(
        qr_id=qr.id,
        source_slug=qr.qr_slug,
        language=payload.language,
        country=extract_verified_country(request),
        landing_path=payload.landing_path[:255],
        session_hash=session_hash,
    )
    db.add(evt)
    db.commit()
    return {
        "tracked": True,
        "qr_slug": qr.qr_slug,
        "role_key": qr.role_key,
    }


@router.get("/list")
def list_leadership_qrs(
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    qrs = db.query(LeadershipQR).order_by(LeadershipQR.created_at.asc()).all()
    results = []
    for qr in qrs:
        visit_count = db.query(QRVisitEvent).filter(QRVisitEvent.qr_id == qr.id).count()
        inquiry_count = (
            db.query(InvestorInquiry)
            .filter(InvestorInquiry.qr_source_slug == qr.qr_slug)
            .count()
        )
        lang_rows = (
            db.query(QRVisitEvent.language, func.count(QRVisitEvent.id))
            .filter(QRVisitEvent.qr_id == qr.id)
            .group_by(QRVisitEvent.language)
            .all()
        )
        results.append(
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
                "visits": visit_count,
                "inquiries": inquiry_count,
                "language_breakdown": {lang: cnt for lang, cnt in lang_rows},
            }
        )
    return results


@router.get("/{qr_slug}/image")
def get_qr_image(qr_slug: str, db: Session = Depends(get_db)):
    qr = db.query(LeadershipQR).filter(LeadershipQR.qr_slug == qr_slug).first()
    if not qr:
        raise HTTPException(status_code=404, detail="QR code not found")
    caption = qr.official_name or qr.role_title_en
    png_bytes = generate_qr_png_bytes(qr.qr_slug, caption)
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f'inline; filename="{qr.qr_slug}.png"'},
    )


@router.patch("/{qr_slug}")
def update_leadership_qr(
    qr_slug: str,
    payload: LeadershipQRUpdateIn,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    qr = db.query(LeadershipQR).filter(LeadershipQR.qr_slug == qr_slug).first()
    if not qr:
        raise HTTPException(status_code=404, detail="QR record not found")

    if payload.official_name is not None:
        qr.official_name = payload.official_name.strip() or None
    if payload.official_contact is not None:
        qr.official_contact = payload.official_contact.strip() or None
    if payload.responsible_employee_id is not None:
        qr.responsible_employee_id = payload.responsible_employee_id.strip() or None
    if payload.is_active is not None:
        qr.is_active = payload.is_active

    log_audit_event(
        db,
        user=admin_user,
        action="update_leadership_qr",
        entity_type="leadership_qr",
        entity_id=qr.id,
        details={"qr_slug": qr.qr_slug, "is_active": qr.is_active},
    )
    db.commit()
    db.refresh(qr)
    return {
        "id": qr.id,
        "role_key": qr.role_key,
        "qr_slug": qr.qr_slug,
        "official_name": qr.official_name,
        "official_contact": qr.official_contact,
        "responsible_employee_id": qr.responsible_employee_id,
        "is_active": qr.is_active,
    }
