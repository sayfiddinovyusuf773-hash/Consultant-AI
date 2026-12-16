import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.config import settings
from app.core.database import get_db
from app.core.security import require_admin, require_staff
from app.models.models import (
    DistrictResource,
    EconomicSector,
    EntityRevisionHistory,
    IncentiveProgram,
    InvestmentOpportunity,
    LandPlot,
    SuccessfulProject,
    User,
    VacantBuilding,
)
from app.schemas.schemas import ApprovalActionIn, EconomicSectorIn


router = APIRouter(tags=["Economic Sectors"])

ALLOWED_DOC_EXTS = {".pdf", ".doc", ".docx", ".xlsx", ".xls", ".png", ".jpg", ".jpeg"}


def _serialize(obj: Any) -> Dict[str, Any]:
    return {col.name: getattr(obj, col.name) for col in obj.__table__.columns}


@router.get("/api/public/sectors")
def list_public_sectors(db: Session = Depends(get_db)):
    sectors = (
        db.query(EconomicSector)
        .filter(EconomicSector.approval_status == "approved", EconomicSector.is_public.is_(True))
        .order_by(EconomicSector.display_order.asc())
        .all()
    )
    return [_serialize(s) for s in sectors]


@router.get("/api/public/sectors/{slug}")
def get_public_sector_detail(slug: str, db: Session = Depends(get_db)):
    sec = (
        db.query(EconomicSector)
        .filter(
            EconomicSector.slug == slug,
            EconomicSector.approval_status == "approved",
            EconomicSector.is_public.is_(True),
        )
        .first()
    )
    if not sec:
        raise HTTPException(status_code=404, detail="Economic sector not found")

    # Match approved opportunities & successful projects to sector by keyword/name
    terms = {
        sec.slug.replace("-", " ").lower(),
        sec.name_uz.lower(),
        sec.name_en.lower(),
        sec.name_ru.lower(),
    }
    term_tokens = [tok for t in terms for tok in t.split() if len(tok) >= 4]

    def matches_sector(text_val: str) -> bool:
        low = text_val.lower()
        return any(tok in low for tok in term_tokens)

    all_opps = (
        db.query(InvestmentOpportunity)
        .filter(
            InvestmentOpportunity.approval_status == "approved",
            InvestmentOpportunity.is_public.is_(True),
            InvestmentOpportunity.is_archived.is_(False),
        )
        .all()
    )
    matched_opps = [_serialize(o) for o in all_opps if matches_sector(f"{o.sector} {o.title_uz} {o.title_en} {o.title_ru}")]

    all_succ = (
        db.query(SuccessfulProject)
        .filter(
            SuccessfulProject.approval_status == "approved",
            SuccessfulProject.is_public.is_(True),
            SuccessfulProject.public_disclosure_approved.is_(True),
        )
        .all()
    )
    matched_succ = [_serialize(s) for s in all_succ if matches_sector(f"{s.sector} {s.title_uz} {s.title_en} {s.title_ru}")]

    lands = (
        db.query(LandPlot)
        .filter(LandPlot.approval_status == "approved", LandPlot.is_public.is_(True))
        .all()
    )
    buildings = (
        db.query(VacantBuilding)
        .filter(VacantBuilding.approval_status == "approved", VacantBuilding.is_public.is_(True))
        .all()
    )
    resources = (
        db.query(DistrictResource)
        .filter(DistrictResource.approval_status == "approved", DistrictResource.is_public.is_(True))
        .all()
    )
    incentives = (
        db.query(IncentiveProgram)
        .filter(IncentiveProgram.approval_status == "approved", IncentiveProgram.is_public.is_(True))
        .all()
    )

    return {
        "sector": _serialize(sec),
        "opportunities": matched_opps,
        "successful_projects": matched_succ,
        "land_plots": [_serialize(l) for l in lands],
        "vacant_buildings": [_serialize(b) for b in buildings],
        "resources": [_serialize(r) for r in resources],
        "incentives": [_serialize(i) for i in incentives],
    }


@router.get("/api/public/sectors/{slug}/documents/{filename}")
def download_sector_document(slug: str, filename: str, db: Session = Depends(get_db)):
    sec = (
        db.query(EconomicSector)
        .filter(
            EconomicSector.slug == slug,
            EconomicSector.approval_status == "approved",
            EconomicSector.is_public.is_(True),
        )
        .first()
    )
    if not sec:
        raise HTTPException(status_code=404, detail="Sector not found")
    docs = sec.documents_json or []
    matched = next((d for d in docs if d.get("stored_name") == filename), None)
    if not matched:
        raise HTTPException(status_code=404, detail="Document not found")
    file_path = settings.upload_path / Path(filename).name
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Document file missing on disk")
    return FileResponse(path=file_path, filename=matched.get("title") or filename)


@router.get("/api/manage/sectors")
def manage_list_sectors(
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    rows = db.query(EconomicSector).order_by(EconomicSector.display_order.asc()).all()
    return [_serialize(r) for r in rows]


@router.post("/api/manage/sectors", status_code=status.HTTP_201_CREATED)
def manage_create_sector(
    payload: EconomicSectorIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    if db.query(EconomicSector).filter(EconomicSector.slug == payload.slug.strip().lower()).first():
        raise HTTPException(status_code=409, detail="Sector slug already exists")

    data = payload.model_dump()
    data["slug"] = payload.slug.strip().lower()
    sec = EconomicSector(
        **data,
        documents_json=[],
        approval_status="draft",
        is_public=False,
        created_by_id=current_user.id,
    )
    db.add(sec)
    db.flush()
    db.add(
        EntityRevisionHistory(
            entity_type="sectors",
            entity_id=sec.id,
            actor_id=current_user.id,
            actor_email=current_user.email,
            action="create",
            snapshot_summary=f"Created sector '{sec.name_uz}' ({sec.slug})",
        )
    )
    log_audit_event(db, user=current_user, action="create", entity_type="sectors", entity_id=sec.id)
    db.commit()
    db.refresh(sec)
    return _serialize(sec)


@router.put("/api/manage/sectors/{sector_id}")
def manage_update_sector(
    sector_id: str,
    payload: EconomicSectorIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    sec = db.query(EconomicSector).filter(EconomicSector.id == sector_id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="Sector not found")

    data = payload.model_dump()
    data["slug"] = payload.slug.strip().lower()
    existing = db.query(EconomicSector).filter(EconomicSector.slug == data["slug"], EconomicSector.id != sector_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Sector slug already exists")

    for k, v in data.items():
        setattr(sec, k, v)

    # Employee edits require admin re-approval before public disclosure
    if current_user.role != "admin":
        sec.approval_status = "pending_approval"
        sec.is_public = False
        sec.rejection_reason = None

    db.add(
        EntityRevisionHistory(
            entity_type="sectors",
            entity_id=sec.id,
            actor_id=current_user.id,
            actor_email=current_user.email,
            action="edit",
            snapshot_summary=f"Updated sector '{sec.name_uz}'; approval={sec.approval_status}",
        )
    )
    log_audit_event(db, user=current_user, action="update", entity_type="sectors", entity_id=sec.id)
    db.commit()
    db.refresh(sec)
    return _serialize(sec)


@router.post("/api/manage/sectors/{sector_id}/workflow")
def manage_sector_workflow(
    sector_id: str,
    payload: ApprovalActionIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    sec = db.query(EconomicSector).filter(EconomicSector.id == sector_id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="Sector not found")

    if payload.action == "submit":
        sec.approval_status = "pending_approval"
        sec.is_public = False
        sec.rejection_reason = None
    else:
        if current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Only administrators can approve, publish, or reject sectors")
        if payload.action in {"approve", "publish"}:
            sec.approval_status = "approved"
            sec.is_public = True
            sec.approved_by_id = current_user.id
            sec.rejection_reason = None
        elif payload.action == "reject":
            sec.approval_status = "rejected"
            sec.is_public = False
            sec.rejection_reason = payload.rejection_reason or "Needs verification"
        elif payload.action in {"unpublish", "archive"}:
            sec.approval_status = "draft"
            sec.is_public = False

    db.add(
        EntityRevisionHistory(
            entity_type="sectors",
            entity_id=sec.id,
            actor_id=current_user.id,
            actor_email=current_user.email,
            action=payload.action,
            snapshot_summary=f"Workflow '{payload.action}' -> {sec.approval_status}",
        )
    )
    log_audit_event(db, user=current_user, action=f"workflow_{payload.action}", entity_type="sectors", entity_id=sec.id)
    db.commit()
    db.refresh(sec)
    return _serialize(sec)


@router.post("/api/manage/sectors/{sector_id}/document")
async def upload_sector_document(
    sector_id: str,
    document: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    sec = db.query(EconomicSector).filter(EconomicSector.id == sector_id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="Sector not found")

    ext = Path(document.filename or "").suffix.lower()
    if ext not in ALLOWED_DOC_EXTS:
        raise HTTPException(status_code=400, detail=f"Unsupported extension '{ext}'")

    content = await document.read()
    if len(content) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds maximum allowed size")

    stored_name = f"sec_{uuid.uuid4().hex}{ext}"
    (settings.upload_path / stored_name).write_bytes(content)

    docs: List[Dict[str, Any]] = list(sec.documents_json or [])
    docs.append(
        {
            "title": Path(document.filename or stored_name).name[:255],
            "stored_name": stored_name,
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    sec.documents_json = docs
    if current_user.role != "admin":
        sec.approval_status = "pending_approval"
        sec.is_public = False

    log_audit_event(db, user=current_user, action="upload_sector_document", entity_type="sectors", entity_id=sec.id)
    db.commit()
    db.refresh(sec)
    return _serialize(sec)
