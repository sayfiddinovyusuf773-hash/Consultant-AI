import re
import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.config import settings
from app.core.database import get_db
from app.core.security import require_staff
from app.models.models import InquiryHistory, InvestorInquiry, LeadershipQR, User
from app.schemas.schemas import InquiryHistoryNoteIn, InquiryUpdateIn


router = APIRouter(prefix="/api/inquiries", tags=["Investor Inquiries"])

ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".xlsx", ".xls", ".png", ".jpg", ".jpeg"}


def _serialize_inquiry(obj: InvestorInquiry) -> dict:
    return {
        "id": obj.id,
        "reference_code": obj.reference_code,
        "investor_name": obj.investor_name,
        "organization": obj.organization,
        "country": obj.country,
        "email": obj.email,
        "phone": obj.phone,
        "preferred_language": obj.preferred_language,
        "investment_amount_usd": obj.investment_amount_usd,
        "sector_interest": obj.sector_interest,
        "target_entity_type": obj.target_entity_type,
        "target_entity_id": obj.target_entity_id,
        "qr_source_slug": obj.qr_source_slug,
        "message": obj.message,
        "attachment_original_name": obj.attachment_original_name,
        "status": obj.status,
        "assigned_to_id": obj.assigned_to_id,
        "internal_notes": obj.internal_notes,
        "created_at": obj.created_at,
        "updated_at": obj.updated_at,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def submit_inquiry(
    investor_name: str = Form(..., min_length=2, max_length=255),
    email: str = Form(..., min_length=5, max_length=255),
    message: str = Form(..., min_length=5, max_length=5000),
    organization: Optional[str] = Form(default=None),
    country: Optional[str] = Form(default=None),
    phone: Optional[str] = Form(default=None),
    preferred_language: str = Form(default="en"),
    investment_amount_usd: Optional[float] = Form(default=None),
    sector_interest: Optional[str] = Form(default=None),
    target_entity_type: Optional[str] = Form(default=None),
    target_entity_id: Optional[str] = Form(default=None),
    qr_source_slug: Optional[str] = Form(default=None),
    attachment: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
):
    if preferred_language not in {"uz", "ru", "en"}:
        preferred_language = "uz"

    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email.strip()):
        raise HTTPException(status_code=422, detail="Invalid email address")

    saved_path = None
    original_name = None

    if attachment and attachment.filename:
        ext = Path(attachment.filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
            )
        content = await attachment.read()
        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if len(content) > max_bytes:
            raise HTTPException(
                status_code=400,
                detail=f"File exceeds maximum size of {settings.MAX_UPLOAD_SIZE_MB} MB",
            )
        safe_name = f"{uuid.uuid4().hex}{ext}"
        dest = settings.upload_path / safe_name
        dest.write_bytes(content)
        saved_path = safe_name
        original_name = Path(attachment.filename).name[:255]

    ref_code = f"MRZ-{uuid.uuid4().hex[:8].upper()}"
    qr_assigned_employee_id = None
    initial_status = "new"
    initial_note = "Inquiry submitted via public portal."
    if qr_source_slug and qr_source_slug.strip():
        qr_obj = (
            db.query(LeadershipQR)
            .filter(LeadershipQR.qr_slug == qr_source_slug.strip())
            .first()
        )
        if qr_obj and qr_obj.responsible_employee_id:
            qr_assigned_employee_id = qr_obj.responsible_employee_id
            initial_status = "assigned"
            initial_note = f"Inquiry submitted via QR ({qr_obj.qr_slug}) and automatically assigned to responsible employee."

    inquiry = InvestorInquiry(
        reference_code=ref_code,
        investor_name=investor_name.strip(),
        organization=organization.strip() if organization else None,
        country=country.strip() if country else None,
        email=email.lower().strip(),
        phone=phone.strip() if phone else None,
        preferred_language=preferred_language,
        investment_amount_usd=investment_amount_usd if investment_amount_usd and investment_amount_usd >= 0 else None,
        sector_interest=sector_interest.strip() if sector_interest else None,
        target_entity_type=target_entity_type,
        target_entity_id=target_entity_id,
        qr_source_slug=qr_source_slug.strip() if qr_source_slug else None,
        message=message.strip(),
        attachment_path=saved_path,
        attachment_original_name=original_name,
        status=initial_status,
        assigned_to_id=qr_assigned_employee_id,
    )
    db.add(inquiry)
    db.flush()
    db.add(
        InquiryHistory(
            inquiry_id=inquiry.id,
            actor_id=None,
            actor_name=inquiry.investor_name,
            old_status=None,
            new_status=initial_status,
            note=initial_note,
        )
    )
    log_audit_event(
        db,
        user=None,
        action="submit_inquiry",
        entity_type="investor_inquiry",
        entity_id=inquiry.id,
        details={"reference_code": ref_code, "qr_source_slug": inquiry.qr_source_slug},
    )
    db.commit()
    db.refresh(inquiry)
    return _serialize_inquiry(inquiry)


@router.get("/track")
def track_inquiry_status(
    reference_code: str = Query(..., min_length=4),
    email: str = Query(..., min_length=5),
    db: Session = Depends(get_db),
):
    inquiry = (
        db.query(InvestorInquiry)
        .filter(
            InvestorInquiry.reference_code == reference_code.strip().upper(),
            InvestorInquiry.email == email.lower().strip(),
        )
        .first()
    )
    if not inquiry:
        raise HTTPException(status_code=404, detail="Inquiry not found for this reference code and email")
    return {
        "reference_code": inquiry.reference_code,
        "status": inquiry.status,
        "sector_interest": inquiry.sector_interest,
        "created_at": inquiry.created_at,
        "updated_at": inquiry.updated_at,
    }


@router.get("")
def list_inquiries(
    status_filter: Optional[str] = Query(default=None),
    qr_source: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    q = db.query(InvestorInquiry)
    if current_user.role != "admin":
        q = q.filter(
            (InvestorInquiry.assigned_to_id == current_user.id)
            | (InvestorInquiry.assigned_to_id.is_(None))
        )
    if status_filter:
        q = q.filter(InvestorInquiry.status == status_filter)
    if qr_source:
        q = q.filter(InvestorInquiry.qr_source_slug == qr_source)
    items = q.order_by(InvestorInquiry.created_at.desc()).all()
    return [_serialize_inquiry(i) for i in items]


@router.get("/{inquiry_id}/history")
def get_inquiry_history(
    inquiry_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    inquiry = db.query(InvestorInquiry).filter(InvestorInquiry.id == inquiry_id).first()
    if not inquiry:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    if current_user.role != "admin" and inquiry.assigned_to_id not in (None, current_user.id):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    rows = (
        db.query(InquiryHistory)
        .filter(InquiryHistory.inquiry_id == inquiry_id)
        .order_by(InquiryHistory.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "inquiry_id": r.inquiry_id,
            "actor_name": r.actor_name,
            "old_status": r.old_status,
            "new_status": r.new_status,
            "note": r.note,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.post("/{inquiry_id}/notes")
def add_inquiry_history_note(
    inquiry_id: str,
    payload: InquiryHistoryNoteIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    inquiry = db.query(InvestorInquiry).filter(InvestorInquiry.id == inquiry_id).first()
    if not inquiry:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    if current_user.role != "admin" and inquiry.assigned_to_id not in (None, current_user.id):
        raise HTTPException(status_code=403, detail="You can only update inquiries assigned to you")

    old_status = inquiry.status
    if payload.status:
        inquiry.status = payload.status
    entry = InquiryHistory(
        inquiry_id=inquiry.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        old_status=old_status,
        new_status=inquiry.status,
        note=payload.note.strip(),
    )
    db.add(entry)
    log_audit_event(
        db,
        user=current_user,
        action="inquiry_communication_note",
        entity_type="investor_inquiry",
        entity_id=inquiry.id,
        details={"old_status": old_status, "new_status": inquiry.status},
    )
    db.commit()
    return {"recorded": True, "status": inquiry.status}


@router.patch("/{inquiry_id}")
def update_inquiry(
    inquiry_id: str,
    payload: InquiryUpdateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    inquiry = db.query(InvestorInquiry).filter(InvestorInquiry.id == inquiry_id).first()
    if not inquiry:
        raise HTTPException(status_code=404, detail="Inquiry not found")

    if current_user.role != "admin" and inquiry.assigned_to_id not in (None, current_user.id):
        raise HTTPException(status_code=403, detail="You can only manage inquiries assigned to you")

    old_status = inquiry.status
    changes = []

    if payload.assigned_to_id is not None:
        if current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Only administrators can reassign inquiries")
        inquiry.assigned_to_id = payload.assigned_to_id or None
        changes.append("responsible employee reassigned")
        if inquiry.assigned_to_id and payload.status is None and inquiry.status == "new":
            inquiry.status = "assigned"

    if payload.status is not None:
        inquiry.status = payload.status
        changes.append(f"status updated to {payload.status}")

    if payload.internal_notes is not None:
        inquiry.internal_notes = payload.internal_notes
        changes.append("internal notes updated")

    if changes or payload.history_note:
        note_text = payload.history_note or "; ".join(changes)
        db.add(
            InquiryHistory(
                inquiry_id=inquiry.id,
                actor_id=current_user.id,
                actor_name=current_user.full_name,
                old_status=old_status,
                new_status=inquiry.status,
                note=note_text,
            )
        )

    log_audit_event(
        db,
        user=current_user,
        action="update_inquiry",
        entity_type="investor_inquiry",
        entity_id=inquiry.id,
        details={"status": inquiry.status, "assigned_to_id": inquiry.assigned_to_id},
    )
    db.commit()
    db.refresh(inquiry)
    return _serialize_inquiry(inquiry)
