from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_staff
from app.models.models import User
from app.services.reporting_service import (
    collect_report_dataset,
    render_excel_report,
    render_pdf_report,
)


router = APIRouter(prefix="/api/admin/reports", tags=["Admin Reports"])

ReportType = Literal[
    "qr_statistics",
    "investor_visits",
    "investment_projects",
    "most_viewed_projects",
    "investor_inquiries",
    "ai_question_analytics",
    "country_language",
]


@router.get("/export")
def export_report(
    report_type: ReportType = Query(...),
    format: Literal["pdf", "xlsx"] = Query(default="pdf"),
    language: Literal["uz", "en", "ru"] = Query(default="uz"),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    try:
        title, headers, rows = collect_report_dataset(
            db=db,
            report_type=report_type,
            start_date=start_date,
            end_date=end_date,
            current_user=current_user,
            language=language,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if format == "xlsx":
        content = render_excel_report(title, headers, rows, start_date, end_date, language=language)
        return Response(
            content=content,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="mirzaobod_{report_type}_{language}.xlsx"'},
        )

    content = render_pdf_report(title, headers, rows, start_date, end_date, language=language)
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="mirzaobod_{report_type}_{language}.pdf"'},
    )
