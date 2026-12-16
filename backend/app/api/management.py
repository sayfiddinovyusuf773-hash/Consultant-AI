import uuid
from pathlib import Path
from typing import Any, Dict, Type
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.config import settings
from app.core.database import get_db
from app.core.security import require_admin, require_staff
from app.models.models import (
    DistrictEnterprise,
    DistrictIndicator,
    DistrictResource,
    EconomicSector,
    EconomicTimeSeries,
    EntityRevisionHistory,
    IncentiveProgram,
    InvestmentOpportunity,
    InvestorInquiry,
    LandPlot,
    LocalDemandRecord,
    Strategy2030Target,
    SuccessfulProject,
    TerritoryProfile,
    User,
    VacantBuilding,
)
from app.schemas.schemas import (
    ApprovalActionIn,
    DistrictEnterpriseIn,
    DistrictResourceIn,
    EconomicTimeSeriesIn,
    IncentiveProgramIn,
    IndicatorUpdateIn,
    LandPlotIn,
    LocalDemandIn,
    OpportunityIn,
    Strategy2030TargetIn,
    SuccessfulProjectIn,
    TerritoryProfileIn,
    VacantBuildingIn,
)


router = APIRouter(prefix="/api/manage", tags=["Staff & Admin Content Management"])

ALLOWED_DOC_EXTENSIONS = {".pdf", ".doc", ".docx", ".xlsx", ".xls", ".png", ".jpg", ".jpeg"}

ENTITY_REGISTRY: Dict[str, Dict[str, Any]] = {
    "opportunities": {"model": InvestmentOpportunity, "schema": OpportunityIn},
    "land-plots": {"model": LandPlot, "schema": LandPlotIn},
    "buildings": {"model": VacantBuilding, "schema": VacantBuildingIn},
    "resources": {"model": DistrictResource, "schema": DistrictResourceIn},
    "incentives": {"model": IncentiveProgram, "schema": IncentiveProgramIn},
    "local-demand": {"model": LocalDemandRecord, "schema": LocalDemandIn},
    "successful-projects": {"model": SuccessfulProject, "schema": SuccessfulProjectIn},
    "time-series": {"model": EconomicTimeSeries, "schema": EconomicTimeSeriesIn},
    "territory-profiles": {"model": TerritoryProfile, "schema": TerritoryProfileIn},
    "enterprises": {"model": DistrictEnterprise, "schema": DistrictEnterpriseIn},
    "strategy-targets": {"model": Strategy2030Target, "schema": Strategy2030TargetIn},
}


def _get_registry_entry(entity_type: str) -> Dict[str, Any]:
    if entity_type not in ENTITY_REGISTRY:
        raise HTTPException(status_code=404, detail=f"Unknown entity type: {entity_type}")
    return ENTITY_REGISTRY[entity_type]


def _serialize(obj: Any) -> Dict[str, Any]:
    return {col.name: getattr(obj, col.name) for col in obj.__table__.columns}


def _record_revision(
    db: Session,
    *,
    entity_type: str,
    entity_id: str,
    user: User,
    action: str,
    summary: str,
) -> None:
    db.add(
        EntityRevisionHistory(
            entity_type=entity_type,
            entity_id=entity_id,
            actor_id=user.id,
            actor_email=user.email,
            action=action,
            snapshot_summary=summary,
        )
    )


def _enforce_property_verification_guard(entity_type: str, data: Dict[str, Any]) -> None:
    """Do not display or store unverified properties as 'available'."""
    if entity_type in {"land-plots", "buildings"}:
        if data.get("verification_status") != "verified" and data.get("availability_status") == "available":
            data["availability_status"] = "pending_verification"


@router.get("/pending-queue")
def get_pending_queue(
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    pending_items = []
    for key, reg in ENTITY_REGISTRY.items():
        model = reg["model"]
        rows = model_rows = (
            db.query(model)
            .filter(model.approval_status == "pending_approval")
            .order_by(model.updated_at.desc())
            .all()
        )
        for r in model_rows:
            pending_items.append(
                {
                    "entity_type": key,
                    "id": r.id,
                    "title": (
                        getattr(r, "title_en", None)
                        or getattr(r, "name_en", None)
                        or getattr(r, "target_name_en", None)
                        or getattr(r, "name", None)
                        or getattr(r, "code", r.id)
                    ),
                    "verification_status": r.verification_status,
                    "updated_at": r.updated_at,
                }
            )
    pending_sectors = (
        db.query(EconomicSector)
        .filter(EconomicSector.approval_status == "pending_approval")
        .order_by(EconomicSector.updated_at.desc())
        .all()
    )
    for s in pending_sectors:
        pending_items.append(
            {
                "entity_type": "sectors",
                "id": s.id,
                "title": s.name_uz,
                "verification_status": s.verification_status,
                "updated_at": s.updated_at,
            }
        )
    new_inquiries = db.query(InvestorInquiry).filter(InvestorInquiry.status == "new").count()
    return {
        "pending_approvals": pending_items,
        "pending_approval_count": len(pending_items),
        "new_inquiries_count": new_inquiries,
    }


@router.get("/indicators")
def list_all_indicators(
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    return [
        _serialize(i)
        for i in db.query(DistrictIndicator).order_by(DistrictIndicator.indicator_key.asc()).all()
    ]


@router.patch("/indicators/{indicator_id}")
def update_indicator(
    indicator_id: str,
    payload: IndicatorUpdateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    item = db.query(DistrictIndicator).filter(DistrictIndicator.id == indicator_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Indicator not found")

    item.value_text = payload.value_text
    item.unit = payload.unit
    item.data_source = payload.data_source
    item.verification_status = payload.verification_status

    if current_user.role == "admin":
        item.approval_status = "approved"
        item.is_public = payload.is_public
    else:
        item.approval_status = "pending_approval"
        item.is_public = False

    _record_revision(
        db,
        entity_type="indicators",
        entity_id=item.id,
        user=current_user,
        action="edit",
        summary=f"Indicator {item.indicator_key} set to '{item.value_text}' ({item.approval_status})",
    )
    log_audit_event(
        db,
        user=current_user,
        action="update_indicator",
        entity_type="district_indicator",
        entity_id=item.id,
        details={"key": item.indicator_key, "approval_status": item.approval_status},
    )
    db.commit()
    db.refresh(item)
    return _serialize(item)


@router.post("/indicators/{indicator_id}/approve")
def approve_indicator(
    indicator_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    item = db.query(DistrictIndicator).filter(DistrictIndicator.id == indicator_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Indicator not found")
    item.approval_status = "approved"
    item.is_public = True
    _record_revision(
        db,
        entity_type="indicators",
        entity_id=item.id,
        user=admin_user,
        action="approve",
        summary=f"Approved indicator {item.indicator_key}",
    )
    log_audit_event(
        db,
        user=admin_user,
        action="approve_indicator",
        entity_type="district_indicator",
        entity_id=item.id,
        details={"key": item.indicator_key},
    )
    db.commit()
    db.refresh(item)
    return _serialize(item)


@router.get("/{entity_type}")
def list_entities(
    entity_type: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    reg = _get_registry_entry(entity_type)
    model = reg["model"]
    items = db.query(model).order_by(model.created_at.desc()).all()
    return [_serialize(i) for i in items]


@router.post("/{entity_type}", status_code=status.HTTP_201_CREATED)
def create_entity(
    entity_type: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    reg = _get_registry_entry(entity_type)
    schema_cls: Type[BaseModel] = reg["schema"]
    model = reg["model"]

    validated = schema_cls(**payload)
    data = validated.model_dump()
    _enforce_property_verification_guard(entity_type, data)

    if "code" in data and db.query(model).filter(model.code == data["code"]).first():
        raise HTTPException(status_code=409, detail=f"Code '{data['code']}' already exists")

    if hasattr(model, "responsible_employee_id") and not data.get("responsible_employee_id"):
        data["responsible_employee_id"] = current_user.id

    obj = model(
        **data,
        approval_status="draft",
        is_public=False,
        created_by_id=current_user.id,
    )
    db.add(obj)
    db.flush()

    title_label = getattr(obj, "title_en", None) or getattr(obj, "code", obj.id)
    _record_revision(
        db,
        entity_type=entity_type,
        entity_id=obj.id,
        user=current_user,
        action="create",
        summary=f"Created draft '{title_label}' (verification: {obj.verification_status})",
    )
    log_audit_event(
        db,
        user=current_user,
        action="create",
        entity_type=entity_type,
        entity_id=obj.id,
        details={"approval_status": obj.approval_status},
    )
    db.commit()
    db.refresh(obj)
    return _serialize(obj)


@router.put("/{entity_type}/{item_id}")
def update_entity(
    entity_type: str,
    item_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    reg = _get_registry_entry(entity_type)
    schema_cls: Type[BaseModel] = reg["schema"]
    model = reg["model"]

    obj = db.query(model).filter(model.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Record not found")

    validated = schema_cls(**payload)
    data = validated.model_dump()
    _enforce_property_verification_guard(entity_type, data)

    if "code" in data:
        existing = db.query(model).filter(model.code == data["code"], model.id != item_id).first()
        if existing:
            raise HTTPException(status_code=409, detail=f"Code '{data['code']}' already exists")

    for k, v in data.items():
        setattr(obj, k, v)

    # Employee modifications require fresh admin approval before public visibility
    if current_user.role != "admin":
        obj.approval_status = "pending_approval"
        obj.is_public = False
        obj.rejection_reason = None

    title_label = getattr(obj, "title_en", None) or getattr(obj, "code", obj.id)
    _record_revision(
        db,
        entity_type=entity_type,
        entity_id=obj.id,
        user=current_user,
        action="edit",
        summary=f"Updated '{title_label}'; status={obj.approval_status}, public={obj.is_public}",
    )
    log_audit_event(
        db,
        user=current_user,
        action="update",
        entity_type=entity_type,
        entity_id=obj.id,
        details={"approval_status": obj.approval_status, "is_public": obj.is_public},
    )
    db.commit()
    db.refresh(obj)
    return _serialize(obj)


@router.post("/{entity_type}/{item_id}/document")
async def upload_supporting_document(
    entity_type: str,
    item_id: str,
    document: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    if entity_type not in {"opportunities", "land-plots", "buildings"}:
        raise HTTPException(status_code=400, detail="Supporting documents apply to projects, land plots, and buildings")

    reg = _get_registry_entry(entity_type)
    model = reg["model"]
    obj = db.query(model).filter(model.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Record not found")

    ext = Path(document.filename or "").suffix.lower()
    if ext not in ALLOWED_DOC_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported extension '{ext}'")

    content = await document.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=400, detail=f"Document exceeds {settings.MAX_UPLOAD_SIZE_MB} MB limit")

    safe_name = f"doc_{uuid.uuid4().hex}{ext}"
    (settings.upload_path / safe_name).write_bytes(content)

    obj.document_path = safe_name
    obj.document_original_name = Path(document.filename or safe_name).name[:255]

    _record_revision(
        db,
        entity_type=entity_type,
        entity_id=obj.id,
        user=current_user,
        action="upload_document",
        summary=f"Uploaded supporting document '{obj.document_original_name}'",
    )
    log_audit_event(
        db,
        user=current_user,
        action="upload_document",
        entity_type=entity_type,
        entity_id=obj.id,
        details={"filename": obj.document_original_name},
    )
    db.commit()
    db.refresh(obj)
    return _serialize(obj)


@router.post("/{entity_type}/{item_id}/workflow")
def transition_workflow(
    entity_type: str,
    item_id: str,
    payload: ApprovalActionIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    reg = _get_registry_entry(entity_type)
    model = reg["model"]
    obj = db.query(model).filter(model.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Record not found")

    action = payload.action

    if action == "submit":
        obj.approval_status = "pending_approval"
        obj.is_public = False
        obj.rejection_reason = None
    elif action in {"approve", "publish", "reject", "unpublish", "archive"}:
        if current_user.role != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only administrators can approve, publish, reject, unpublish, or archive records.",
            )
        if action in {"approve", "publish"}:
            if entity_type in {"successful-projects", "enterprises"} and not getattr(obj, "public_disclosure_approved", False):
                raise HTTPException(
                    status_code=400,
                    detail=f"{entity_type} require public_disclosure_approved=true before publishing.",
                )
            obj.approval_status = "approved"
            obj.is_public = True
            if hasattr(obj, "is_archived"):
                obj.is_archived = False
            obj.approved_by_id = current_user.id
            obj.rejection_reason = None
        elif action == "reject":
            obj.approval_status = "rejected"
            obj.is_public = False
            obj.rejection_reason = payload.rejection_reason or "Returned by administrator for revision."
        elif action == "unpublish":
            obj.approval_status = "draft"
            obj.is_public = False
        elif action == "archive":
            obj.approval_status = "archived"
            obj.is_public = False
            if hasattr(obj, "is_archived"):
                obj.is_archived = True

    _record_revision(
        db,
        entity_type=entity_type,
        entity_id=obj.id,
        user=current_user,
        action=action,
        summary=f"Workflow '{action}' -> approval_status={obj.approval_status}, is_public={obj.is_public}",
    )
    log_audit_event(
        db,
        user=current_user,
        action=f"workflow_{action}",
        entity_type=entity_type,
        entity_id=obj.id,
        details={"approval_status": obj.approval_status, "is_public": obj.is_public},
    )
    db.commit()
    db.refresh(obj)
    return _serialize(obj)


@router.get("/{entity_type}/{item_id}/history")
def get_entity_history(
    entity_type: str,
    item_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_staff),
):
    rows = (
        db.query(EntityRevisionHistory)
        .filter(
            EntityRevisionHistory.entity_type == entity_type,
            EntityRevisionHistory.entity_id == item_id,
        )
        .order_by(EntityRevisionHistory.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "actor_email": r.actor_email,
            "action": r.action,
            "snapshot_summary": r.snapshot_summary,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.delete("/{entity_type}/{item_id}")
def delete_entity(
    entity_type: str,
    item_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    reg = _get_registry_entry(entity_type)
    model = reg["model"]
    obj = db.query(model).filter(model.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Record not found")

    log_audit_event(
        db,
        user=admin_user,
        action="delete",
        entity_type=entity_type,
        entity_id=obj.id,
    )
    db.delete(obj)
    db.commit()
    return {"deleted": True, "id": item_id}
