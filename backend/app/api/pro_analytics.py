from datetime import datetime, timezone
from io import BytesIO
from typing import Any, Dict, List, Literal, Optional
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import (
    DistrictEnterprise,
    DistrictIndicator,
    EconomicTimeSeries,
    Strategy2030Target,
    TerritoryProfile,
)
from app.services.reporting_service import _register_unicode_fonts


router = APIRouter(prefix="/api/public", tags=["Mirzaobod Pro Statistics & Charts"])


def _serialize(obj: Any) -> Dict[str, Any]:
    return {col.name: getattr(obj, col.name) for col in obj.__table__.columns}


@router.get("/economy-series")
def get_public_economy_series(
    domain: Optional[str] = Query(default=None),
    start_year: Optional[int] = Query(default=None, ge=2000, le=2050),
    end_year: Optional[int] = Query(default=None, ge=2000, le=2050),
    db: Session = Depends(get_db),
):
    q = db.query(EconomicTimeSeries).filter(
        EconomicTimeSeries.approval_status == "approved",
        EconomicTimeSeries.is_public.is_(True),
    )
    if domain:
        q = q.filter(EconomicTimeSeries.domain == domain)
    if start_year is not None:
        q = q.filter(EconomicTimeSeries.year >= start_year)
    if end_year is not None:
        q = q.filter(EconomicTimeSeries.year <= end_year)

    rows = q.order_by(EconomicTimeSeries.year.asc(), EconomicTimeSeries.metric_key.asc()).all()
    serialized = [_serialize(r) for r in rows]

    by_domain: Dict[str, List[Dict[str, Any]]] = {}
    for item in serialized:
        by_domain.setdefault(item["domain"], []).append(item)

    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "count": len(serialized),
        "series": serialized,
        "by_domain": by_domain,
    }


@router.get("/demography")
def get_public_demography(
    start_year: Optional[int] = Query(default=None, ge=2000, le=2050),
    end_year: Optional[int] = Query(default=None, ge=2000, le=2050),
    db: Session = Depends(get_db),
):
    q = db.query(EconomicTimeSeries).filter(
        EconomicTimeSeries.approval_status == "approved",
        EconomicTimeSeries.is_public.is_(True),
        EconomicTimeSeries.domain.in_(["demography_population", "demography_structure"]),
    )
    if start_year is not None:
        q = q.filter(EconomicTimeSeries.year >= start_year)
    if end_year is not None:
        q = q.filter(EconomicTimeSeries.year <= end_year)

    series = [_serialize(r) for r in q.order_by(EconomicTimeSeries.year.asc()).all()]
    pop_ind = (
        db.query(DistrictIndicator)
        .filter(
            DistrictIndicator.indicator_key.in_(["district_population", "workforce_reserve"]),
            DistrictIndicator.is_public.is_(True),
        )
        .all()
    )
    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "indicators": [_serialize(i) for i in pop_ind],
        "population_series": [s for s in series if s["domain"] == "demography_population"],
        "structure_series": [s for s in series if s["domain"] == "demography_structure"],
    }


@router.get("/territory-profiles")
def get_public_territory_profiles(
    territory_type: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(TerritoryProfile).filter(
        TerritoryProfile.approval_status == "approved",
        TerritoryProfile.is_public.is_(True),
    )
    if territory_type:
        q = q.filter(TerritoryProfile.territory_type == territory_type)
    rows = q.order_by(TerritoryProfile.code.asc()).all()
    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "count": len(rows),
        "profiles": [_serialize(r) for r in rows],
    }


@router.get("/enterprises")
def get_public_enterprises(
    sector: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(DistrictEnterprise).filter(
        DistrictEnterprise.approval_status == "approved",
        DistrictEnterprise.is_public.is_(True),
        DistrictEnterprise.public_disclosure_approved.is_(True),
    )
    if sector:
        q = q.filter(DistrictEnterprise.sector == sector)
    rows = q.order_by(DistrictEnterprise.name.asc()).all()
    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "count": len(rows),
        "enterprises": [_serialize(r) for r in rows],
    }


@router.get("/strategy-2030")
def get_public_strategy_2030(db: Session = Depends(get_db)):
    rows = (
        db.query(Strategy2030Target)
        .filter(
            Strategy2030Target.approval_status == "approved",
            Strategy2030Target.is_public.is_(True),
        )
        .order_by(Strategy2030Target.year.asc())
        .all()
    )
    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "count": len(rows),
        "targets": [_serialize(r) for r in rows],
    }


@router.get("/charts/export-pdf")
def export_charts_pdf(
    domain: Optional[str] = Query(default=None),
    language: Literal["uz", "en", "ru"] = Query(default="uz"),
    start_year: Optional[int] = Query(default=None, ge=2000, le=2050),
    end_year: Optional[int] = Query(default=None, ge=2000, le=2050),
    db: Session = Depends(get_db),
):
    q = db.query(EconomicTimeSeries).filter(
        EconomicTimeSeries.approval_status == "approved",
        EconomicTimeSeries.is_public.is_(True),
    )
    if domain:
        q = q.filter(EconomicTimeSeries.domain == domain)
    if start_year is not None:
        q = q.filter(EconomicTimeSeries.year >= start_year)
    if end_year is not None:
        q = q.filter(EconomicTimeSeries.year <= end_year)

    rows = q.order_by(EconomicTimeSeries.year.asc(), EconomicTimeSeries.metric_key.asc()).all()

    font_reg, font_bold = _register_unicode_fonts()
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=landscape(A4),
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title="Mirzaobod Economic Charts Report",
    )
    styles = getSampleStyleSheet()
    title_st = ParagraphStyle("ChartTitle", parent=styles["Title"], fontName=font_bold, fontSize=14)
    norm_st = ParagraphStyle("ChartNorm", parent=styles["Normal"], fontName=font_reg, fontSize=8.5)
    head_st = ParagraphStyle("ChartHead", parent=styles["Normal"], fontName=font_bold, fontSize=8.5, textColor=colors.white)

    title_map = {
        "uz": "Mirzaobod tumani — Tasdiqlangan iqtisodiy grafiklar hisoboti",
        "en": "Mirzaobod District — Verified Economic Charts Report",
        "ru": "Мирзаабадский район — Отчет по подтвержденным экономическим графикам",
    }
    headers_map = {
        "uz": ["Yil", "Yo'nalish", "Ko'rsatkich", "Qiymat", "Ikkinchi qiymat", "Birlik", "Manba", "Holat"],
        "en": ["Year", "Domain", "Indicator", "Value", "Secondary Value", "Unit", "Data Source", "Verification"],
        "ru": ["Год", "Направление", "Показатель", "Значение", "Доп. значение", "Ед. изм.", "Источник", "Статус"],
    }
    empty_map = {
        "uz": "Tasdiqlangan grafik ma'lumotlari hali kiritilmagan.",
        "en": "No verified chart statistics have been entered yet.",
        "ru": "Подтвержденные данные для графиков еще не внесены.",
    }

    story: List[Any] = [
        Paragraph(title_map[language], title_st),
        Paragraph(
            f"Mirzaobod District | Domain: {domain or 'All'} | {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
            norm_st,
        ),
        Spacer(1, 8),
    ]

    # Render vector BarChart when real approved numeric series exist
    if rows:
        chart_rows = rows[:12]
        drawing = Drawing(680, 175)
        bc = VerticalBarChart()
        bc.x = 50
        bc.y = 30
        bc.height = 125
        bc.width = 580
        primary_vals = [float(r.value) for r in chart_rows]
        has_secondary = any(r.secondary_value is not None for r in chart_rows)
        if has_secondary:
            sec_vals = [float(r.secondary_value or 0.0) for r in chart_rows]
            bc.data = [primary_vals, sec_vals]
            bc.bars[1].fillColor = colors.HexColor("#0284c7")
        else:
            bc.data = [primary_vals]
        bc.bars[0].fillColor = colors.HexColor("#059669")
        bc.valueAxis.valueMin = 0
        bc.categoryAxis.categoryNames = [
            f"{r.year} ({r.period_label})" if r.period_label else str(r.year) for r in chart_rows
        ]
        bc.categoryAxis.labels.fontSize = 7
        bc.valueAxis.labels.fontSize = 7
        drawing.add(bc)
        story.append(drawing)
        story.append(Spacer(1, 8))

    headers = headers_map[language]
    table_data = [[Paragraph(h, head_st) for h in headers]]
    if not rows:
        table_data.append(
            [Paragraph(empty_map[language], norm_st)]
            + [Paragraph("", norm_st)] * (len(headers) - 1)
        )
    else:
        for r in rows:
            title_txt = getattr(r, f"title_{language}", None) or r.title_uz
            table_data.append(
                [
                    Paragraph(str(r.year), norm_st),
                    Paragraph(r.domain, norm_st),
                    Paragraph(title_txt, norm_st),
                    Paragraph(f"{r.value:,.2f}", norm_st),
                    Paragraph(f"{r.secondary_value:,.2f}" if r.secondary_value is not None else "-", norm_st),
                    Paragraph(r.unit, norm_st),
                    Paragraph(r.data_source, norm_st),
                    Paragraph(r.verification_status, norm_st),
                ]
            )

    tbl = Table(table_data, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#072219")),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(tbl)
    doc.build(story)

    return Response(
        content=buf.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="mirzaobod_charts_{language}.pdf"'},
    )
