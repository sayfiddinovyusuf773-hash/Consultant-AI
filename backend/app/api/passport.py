from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.schemas import PassportRequest
from app.services.pdf_passport import build_project_passport_data, generate_passport_pdf_bytes


router = APIRouter(prefix="/api/passport", tags=["Project Passport"])


@router.post("/preview")
def preview_passport(payload: PassportRequest, db: Session = Depends(get_db)):
    return build_project_passport_data(db, payload)


@router.post("/generate")
def generate_passport_pdf(payload: PassportRequest, db: Session = Depends(get_db)):
    pdf_bytes = generate_passport_pdf_bytes(db, payload)
    filename = "Mirzaobod_Project_Passport.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
