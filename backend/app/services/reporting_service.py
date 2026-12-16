from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.api.admin_analytics import (
    get_ai_question_analytics,
    get_geography_and_language_analytics,
    get_project_view_analytics,
    get_qr_analytics,
    _parse_date_bounds,
    _apply_date_filter,
)
from app.models.models import InvestmentOpportunity, InvestorInquiry, PageVisitAnalytics, User


def _register_unicode_fonts() -> Tuple[str, str]:
    arial = Path("C:/Windows/Fonts/arial.ttf")
    arial_bd = Path("C:/Windows/Fonts/arialbd.ttf")
    if arial.exists():
        try:
            if "AppUnicode" not in pdfmetrics.getRegisteredFontNames():
                pdfmetrics.registerFont(TTFont("AppUnicode", str(arial)))
            if arial_bd.exists() and "AppUnicodeBold" not in pdfmetrics.getRegisteredFontNames():
                pdfmetrics.registerFont(TTFont("AppUnicodeBold", str(arial_bd)))
                return "AppUnicode", "AppUnicodeBold"
            return "AppUnicode", "AppUnicode"
        except Exception:
            pass
    return "Helvetica", "Helvetica-Bold"


REPORT_TITLES: Dict[str, Dict[str, str]] = {
    "qr_statistics": {
        "uz": "Mirzaobod tumani — QR kodlar statistikasi hisoboti",
        "en": "Mirzaobod District — QR Statistics Report",
        "ru": "Мирзаабадский район — Отчет по статистике QR-кодов",
    },
    "investor_visits": {
        "uz": "Mirzaobod tumani — Investor tashriflari hisoboti",
        "en": "Mirzaobod District — Investor Visits Report",
        "ru": "Мирзаабадский район — Отчет по визитам инвесторов",
    },
    "investment_projects": {
        "uz": "Mirzaobod tumani — Investitsiya loyihalari hisoboti",
        "en": "Mirzaobod District — Investment Projects Report",
        "ru": "Мирзаабадский район — Отчет по инвестиционным проектам",
    },
    "most_viewed_projects": {
        "uz": "Mirzaobod tumani — Eng ko'p ko'rilgan loyihalar hisoboti",
        "en": "Mirzaobod District — Most Viewed Projects Report",
        "ru": "Мирзаабадский район — Отчет по самым просматриваемым проектам",
    },
    "investor_inquiries": {
        "uz": "Mirzaobod tumani — Investor murojaatlari CRM hisoboti",
        "en": "Mirzaobod District — Investor Inquiries CRM Report",
        "ru": "Мирзаабадский район — CRM-отчет по обращениям инвесторов",
    },
    "ai_question_analytics": {
        "uz": "Mirzaobod tumani — AI savollari tahlili hisoboti",
        "en": "Mirzaobod District — AI Question Analytics Report",
        "ru": "Мирзаабадский район — Отчет по аналитике ИИ-вопросов",
    },
    "country_language": {
        "uz": "Mirzaobod tumani — Davlat va til statistikasi hisoboti",
        "en": "Mirzaobod District — Country & Language Statistics Report",
        "ru": "Мирзаабадский район — Отчет по странам и языкам",
    },
}

REPORT_HEADERS: Dict[str, Dict[str, List[str]]] = {
    "qr_statistics": {
        "uz": ["Lavozim", "QR slug", "Mas'ul shaxs", "Jami tashriflar", "Noyob tashriflar", "Murojaatlar", "Tillar"],
        "en": ["Role", "QR Slug", "Official Name", "Total Visits", "Unique Visits", "Inquiries", "Languages"],
        "ru": ["Должность", "QR-код", "Ответственный", "Всего визитов", "Уникальных", "Обращения", "Языки"],
    },
    "investor_visits": {
        "uz": ["Sana (UTC)", "Sahifa", "Til", "Davlat", "Manba", "QR slug"],
        "en": ["Date (UTC)", "Path", "Language", "Country", "Traffic Source", "QR Slug"],
        "ru": ["Дата (UTC)", "Страница", "Язык", "Страна", "Источник", "QR-код"],
    },
    "investment_projects": {
        "uz": ["Loyiha nomi", "Soha", "Taxminiy summa (USD)", "Tasdiq holati", "Ruxsat holati", "Ommaviy", "Arxiv"],
        "en": ["Title", "Sector", "Est. Investment (USD)", "Verification", "Approval", "Public", "Archived"],
        "ru": ["Название проекта", "Отрасль", "Оценка инвестиций (USD)", "Верификация", "Согласование", "Публичный", "Архив"],
    },
    "most_viewed_projects": {
        "uz": ["Loyiha nomi", "Soha", "Holat", "Ko'rishlar", "Noyob ko'ruvchilar", "Murojaatlar", "Faollik (%)"],
        "en": ["Project Title", "Sector", "Approval Status", "Total Views", "Unique Viewers", "Inquiries", "Engagement (%)"],
        "ru": ["Название проекта", "Отрасль", "Статус", "Просмотры", "Уникальные", "Обращения", "Вовлеченность (%)"],
    },
    "investor_inquiries": {
        "uz": ["ID", "Investor", "Kompaniya", "Davlat", "Til", "Summa (USD)", "Soha", "QR manba", "Holat", "Sana"],
        "en": ["Inquiry ID", "Investor Name", "Company", "Country", "Language", "Est. Amount (USD)", "Sector", "QR Source", "Status", "Created At"],
        "ru": ["ID", "Инвестор", "Компания", "Страна", "Язык", "Сумма (USD)", "Отрасль", "QR-источник", "Статус", "Дата"],
    },
    "ai_question_analytics": {
        "uz": ["Savol matni", "Soni", "Til", "Tasdiqlangan javob mavjudmi"],
        "en": ["Question Preview", "Count", "Language", "Verified Answer Available"],
        "ru": ["Текст вопроса", "Количество", "Язык", "Наличие подтвержденного ответа"],
    },
    "country_language": {
        "uz": ["Yo'nalish", "Kategoriya", "Soni"],
        "en": ["Dimension", "Category", "Count"],
        "ru": ["Измерение", "Категория", "Количество"],
    },
}


def collect_report_dataset(
    db: Session,
    report_type: str,
    start_date: Optional[str],
    end_date: Optional[str],
    current_user: User,
    language: str = "uz",
) -> Tuple[str, List[str], List[List[Any]]]:
    lang = language if language in {"uz", "en", "ru"} else "uz"
    start_dt, end_dt = _parse_date_bounds(start_date, end_date)
    title = REPORT_TITLES.get(report_type, {}).get(lang)
    headers = REPORT_HEADERS.get(report_type, {}).get(lang)
    if not title or not headers:
        raise ValueError(f"Unsupported report type: {report_type}")

    yes_txt = {"uz": "Ha", "en": "Yes", "ru": "Да"}[lang]
    no_txt = {"uz": "Yo'q", "en": "No", "ru": "Нет"}[lang]

    if report_type == "qr_statistics":
        data = get_qr_analytics(start_date=start_date, end_date=end_date, qr_slug=None, db=db, _=current_user)
        rows = [
            [
                q.get(f"role_title_{lang}") or q["role_title_en"],
                q["qr_slug"],
                q["official_name"] or "-",
                q["total_visits"],
                q["unique_measurable_visits"],
                q["inquiries_count"],
                str(q["language_breakdown"]),
            ]
            for q in data["qrs"]
        ]
        return title, headers, rows

    if report_type == "investor_visits":
        visits = _apply_date_filter(
            db.query(PageVisitAnalytics), PageVisitAnalytics.created_at, start_dt, end_dt
        ).order_by(PageVisitAnalytics.created_at.desc()).limit(1000).all()
        rows = [
            [
                v.created_at.strftime("%Y-%m-%d %H:%M") if v.created_at else "",
                v.path,
                v.language,
                v.country,
                v.traffic_source,
                v.qr_source_slug or "-",
            ]
            for v in visits
        ]
        return title, headers, rows

    if report_type == "investment_projects":
        projects = db.query(InvestmentOpportunity).order_by(InvestmentOpportunity.created_at.desc()).all()
        rows = [
            [
                getattr(p, f"title_{lang}", None) or p.title_uz,
                p.sector,
                p.estimated_investment_usd if p.estimated_investment_usd is not None else "-",
                p.verification_status,
                p.approval_status,
                yes_txt if p.is_public else no_txt,
                yes_txt if p.is_archived else no_txt,
            ]
            for p in projects
        ]
        return title, headers, rows

    if report_type == "most_viewed_projects":
        data = get_project_view_analytics(start_date=start_date, end_date=end_date, sector=None, db=db, _=current_user)
        rows = [
            [
                p["title"],
                p["sector"],
                p["approval_status"],
                p["views"],
                p["unique_viewers"],
                p["inquiries"],
                p["engagement_rate_pct"],
            ]
            for p in data["projects"]
        ]
        return title, headers, rows

    if report_type == "investor_inquiries":
        q = _apply_date_filter(db.query(InvestorInquiry), InvestorInquiry.created_at, start_dt, end_dt)
        inquiries = q.order_by(InvestorInquiry.created_at.desc()).all()
        rows = [
            [
                i.reference_code,
                i.investor_name,
                i.organization or "-",
                i.country or "-",
                i.preferred_language,
                i.investment_amount_usd if i.investment_amount_usd is not None else "-",
                i.sector_interest or "-",
                i.qr_source_slug or "-",
                i.status,
                i.created_at.strftime("%Y-%m-%d") if i.created_at else "",
            ]
            for i in inquiries
        ]
        return title, headers, rows

    if report_type == "ai_question_analytics":
        data = get_ai_question_analytics(start_date=start_date, end_date=end_date, db=db, _=current_user)
        rows = [
            [
                q["question"],
                q["count"],
                q["language"],
                yes_txt if q["has_verified_answer"] else no_txt,
            ]
            for q in data["top_questions"]
        ]
        return title, headers, rows

    data = get_geography_and_language_analytics(start_date=start_date, end_date=end_date, db=db, _=current_user)
    rows = []
    for c in data["by_country"]:
        rows.append(["Country", c["country"], c["visits"]])
    for l in data["by_language"]:
        rows.append(["Language", l["language"].upper(), l["visits"]])
    for s in data["by_traffic_source"]:
        rows.append(["Source", s["source"], s["visits"]])
    return title, headers, rows


def render_excel_report(
    title: str,
    headers: List[str],
    rows: List[List[Any]],
    start_date: Optional[str],
    end_date: Optional[str],
    language: str = "uz",
) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Report"

    meta_jurisdiction = {
        "uz": "Hudud: Mirzaobod tumani, Sirdaryo viloyati",
        "en": "Jurisdiction: Mirzaobod District, Sirdaryo Region",
        "ru": "Территория: Мирзаабадский район, Сырдарьинская область",
    }.get(language, "Mirzaobod District")

    ws.append([title])
    ws["A1"].font = Font(bold=True, size=14, color="072219")
    ws.append([f"{meta_jurisdiction} | {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"])
    ws.append([f"{start_date or '...'} — {end_date or '...'}"])
    ws.append([])

    header_row_idx = 5
    ws.append(headers)
    fill = PatternFill(start_color="072219", end_color="072219", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF")
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=header_row_idx, column=col_idx)
        cell.fill = fill
        cell.font = header_font

    for r in rows:
        ws.append(r)

    for col in ws.columns:
        max_len = 14
        col_letter = col[0].column_letter
        for cell in col:
            val = str(cell.value or "")
            if len(val) > max_len:
                max_len = min(len(val), 48)
        ws.column_dimensions[col_letter].width = max_len + 3

    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()


def render_pdf_report(
    title: str,
    headers: List[str],
    rows: List[List[Any]],
    start_date: Optional[str],
    end_date: Optional[str],
    language: str = "uz",
) -> bytes:
    font_reg, font_bold = _register_unicode_fonts()
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=landscape(A4),
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title=title,
    )
    styles = getSampleStyleSheet()
    title_st = ParagraphStyle("RepTitle", parent=styles["Title"], fontName=font_bold, fontSize=14)
    norm_st = ParagraphStyle("RepNorm", parent=styles["Normal"], fontName=font_reg, fontSize=8.5)
    head_st = ParagraphStyle("RepHead", parent=styles["Normal"], fontName=font_bold, fontSize=8.5, textColor=colors.white)

    empty_msg = {
        "uz": "Tanlangan davr uchun ma'lumot topilmadi",
        "en": "No records found for selected period",
        "ru": "Записи за выбранный период не найдены",
    }.get(language, "No records found")

    story: List[Any] = [
        Paragraph(title, title_st),
        Paragraph(
            f"Mirzaobod District | {start_date or '...'} — {end_date or '...'} | {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
            norm_st,
        ),
        Spacer(1, 8),
    ]

    table_data = [[Paragraph(str(h), head_st) for h in headers]] + [
        [Paragraph(str(c if c is not None else "-"), norm_st) for c in row]
        for row in rows
    ]
    if not rows:
        table_data.append([Paragraph(empty_msg, norm_st)] + [Paragraph("", norm_st)] * (len(headers) - 1))

    tbl = Table(table_data, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#072219")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(tbl)
    doc.build(story)
    return buf.getvalue()
