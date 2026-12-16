from datetime import datetime, timezone
from io import BytesIO
from typing import Any, Dict, List, Optional
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.models.models import (
    DistrictResource,
    IncentiveProgram,
    InvestmentOpportunity,
    LandPlot,
    VacantBuilding,
)
from app.schemas.schemas import PassportRequest


def _pick_lang_field(obj: Any, base: str, lang: str) -> str:
    val = getattr(obj, f"{base}_{lang}", None) or getattr(obj, f"{base}_en", None) or ""
    return str(val)


def build_project_passport_data(db: Session, req: PassportRequest) -> Dict[str, Any]:
    lang = req.language
    opp: Optional[InvestmentOpportunity] = None
    if req.opportunity_id:
        opp = (
            db.query(InvestmentOpportunity)
            .filter(
                InvestmentOpportunity.id == req.opportunity_id,
                InvestmentOpportunity.approval_status == "approved",
                InvestmentOpportunity.is_public.is_(True),
            )
            .first()
        )

    approved_lands = (
        db.query(LandPlot)
        .filter(LandPlot.approval_status == "approved", LandPlot.is_public.is_(True))
        .limit(5)
        .all()
    )
    approved_buildings = (
        db.query(VacantBuilding)
        .filter(VacantBuilding.approval_status == "approved", VacantBuilding.is_public.is_(True))
        .limit(5)
        .all()
    )
    approved_resources = (
        db.query(DistrictResource)
        .filter(DistrictResource.approval_status == "approved", DistrictResource.is_public.is_(True))
        .limit(8)
        .all()
    )
    approved_incentives = (
        db.query(IncentiveProgram)
        .filter(IncentiveProgram.approval_status == "approved", IncentiveProgram.is_public.is_(True))
        .limit(6)
        .all()
    )

    missing_items: List[str] = []

    if opp:
        project_name = _pick_lang_field(opp, "title", lang)
        sector = opp.sector
        investment_amount = (
            f"{opp.estimated_investment_usd:,.0f} {opp.currency} [{opp.verification_status.upper()}]"
            if opp.estimated_investment_usd is not None
            else "Not specified in verified record — requires feasibility confirmation"
        )
        description = _pick_lang_field(opp, "description", lang)
        land_building_text = opp.land_or_building_ref or (
            "No specific parcel assigned to this opportunity yet."
        )
        raw_materials = opp.raw_materials_info or "Not yet specified at project level."
        infrastructure = opp.infrastructure_info or "Not yet verified for this project."
        financing = opp.financing_incentives_info or "No project-specific financing attached."
        risks_and_gaps = opp.risks_and_gaps or ""
        contact_details = (
            opp.contact_note
            or "Submit an official inquiry via CONSULTANT AI to reach the Mirzaobod District Responsible Employee."
        )
        source_ref = opp.source_reference or "Mirzaobod District Approved Investment Catalog"
        opp_status = opp.verification_status
    else:
        project_name = req.custom_project_name or "Custom Mirzaobod Investment Concept"
        sector = req.custom_sector or "Not specified"
        investment_amount = (
            f"{req.custom_estimated_investment_usd:,.0f} USD [USER/ESTIMATE INPUT]"
            if req.custom_estimated_investment_usd is not None
            else "Not provided [MISSING]"
        )
        description = (
            req.custom_description
            or "Custom investor project concept scoped exclusively to Mirzaobod District, Sirdaryo Region."
        )
        land_building_text = "No specific verified parcel linked directly to custom scenario."
        raw_materials = "See district verified raw material registry below (if available)."
        infrastructure = "Site-specific utility capacity must be verified by Mirzaobod Responsible Employee."
        financing = "Subject to statutory eligibility verification against approved district/state programs."
        risks_and_gaps = ""
        contact_details = (
            "Contact the Mirzaobod District Investment Department Responsible Employee via the platform Contact module."
        )
        source_ref = "Investor Custom Passport Scenario + Verified Mirzaobod Database"
        opp_status = "estimated"

    if approved_lands:
        land_lines = [
            f"[VERIFIED] Land {l.code} ({l.location_mahalla}): {l.area_hectares or 'N/A'} ha, {l.zoning_type}"
            for l in approved_lands
        ]
    else:
        land_lines = ["[MISSING VERIFIED DATA] No approved public land plots currently published in Mirzaobod registry."]
        missing_items.append("Approved public land plot availability & cadastre coordinates")

    if approved_buildings:
        bldg_lines = [
            f"[VERIFIED] Building {b.code} ({b.location_mahalla}): {b.total_area_sqm or 'N/A'} sqm"
            for b in approved_buildings
        ]
    else:
        bldg_lines = ["[MISSING VERIFIED DATA] No approved vacant buildings currently published in Mirzaobod registry."]
        missing_items.append("Approved public vacant building inventory")

    if approved_resources:
        resource_lines = [
            f"[VERIFIED] {_pick_lang_field(r, 'title', lang)}: {r.annual_volume_or_count or 'N/A'} {r.unit or ''}"
            for r in approved_resources
        ]
    else:
        resource_lines = ["[MISSING VERIFIED DATA] District agricultural/raw material/workforce records awaiting approval."]
        missing_items.append("Verified local raw material supply volumes and workforce counts")

    if approved_incentives:
        incentive_lines = [
            f"[{i.verification_status.upper()}] {_pick_lang_field(i, 'title', lang)} — {i.terms_summary}"
            for i in approved_incentives
        ]
    else:
        incentive_lines = ["[MISSING VERIFIED DATA] No verified tax/bank incentive records currently published."]
        missing_items.append("Verified district/national tax benefits and commercial bank credit terms")

    # Explicit financial assumptions (never presented as verified fact)
    est_capex = (
        opp.estimated_investment_usd
        if opp and opp.estimated_investment_usd is not None
        else req.custom_estimated_investment_usd
    )
    estimates_block: List[str] = []
    if req.include_financial_estimates and est_capex is not None and est_capex > 0:
        eq_pct = req.assumed_equity_ratio_pct if req.assumed_equity_ratio_pct is not None else 40.0
        debt_pct = 100.0 - eq_pct
        eq_amt = est_capex * (eq_pct / 100.0)
        debt_amt = est_capex * (debt_pct / 100.0)
        estimates_block.append(
            f"[ESTIMATE / ASSUMPTION] Indicative Capital Split assuming {eq_pct:.0f}% Equity (${eq_amt:,.0f}) / "
            f"{debt_pct:.0f}% Debt (${debt_amt:,.0f}). Actual bank financing terms are NOT verified unless listed under Incentives."
        )
        if req.assumed_payback_years:
            implied_annual_cf = est_capex / req.assumed_payback_years
            estimates_block.append(
                f"[ESTIMATE / ASSUMPTION] With user-supplied payback assumption of {req.assumed_payback_years:.1f} years, "
                f"indicative required average net annual cash flow is ~${implied_annual_cf:,.0f}/yr (pre-feasibility only)."
            )
    else:
        estimates_block.append(
            "[NOT COMPUTED] No verified CAPEX figure available; financial projections cannot be reliably estimated without official feasibility inputs."
        )

    if opp and opp.financial_estimates_json:
        estimates_block.append(f"[STORED ESTIMATE ASSUMPTIONS] {opp.financial_estimates_json}")

    combined_risks = []
    if risks_and_gaps:
        combined_risks.append(risks_and_gaps)
    if missing_items:
        combined_risks.append("Missing verified records: " + "; ".join(missing_items))
    combined_risks.append(
        "All estimates/assumptions require site inspection, engineering utility confirmation, and formal approval with Mirzaobod District authorities."
    )

    return {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "jurisdiction": "Mirzaobod District, Sirdaryo Region, Republic of Uzbekistan",
        "project_name": project_name,
        "sector": sector,
        "estimated_investment_amount": investment_amount,
        "verification_tag": opp_status,
        "source_reference": source_ref,
        "description": description,
        "land_or_building_summary": land_building_text,
        "verified_land_plots": land_lines,
        "verified_buildings": bldg_lines,
        "raw_materials_info": raw_materials,
        "verified_district_resources": resource_lines,
        "infrastructure_info": infrastructure,
        "financing_summary": financing,
        "verified_incentives": incentive_lines,
        "financial_estimates": estimates_block,
        "risks_and_missing_info": combined_risks,
        "contact_details": contact_details,
    }


def generate_passport_pdf_bytes(db: Session, req: PassportRequest) -> bytes:
    data = build_project_passport_data(db, req)
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"Project Passport - {data['project_name']}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "PassportTitle",
        parent=styles["Heading1"],
        fontSize=16,
        leading=20,
        textColor=colors.HexColor("#072219"),
        spaceAfter=4,
    )
    sub_style = ParagraphStyle(
        "PassportSub",
        parent=styles["Normal"],
        fontSize=9,
        textColor=colors.HexColor("#0369a1"),
        spaceAfter=10,
    )
    sec_style = ParagraphStyle(
        "SectionHead",
        parent=styles["Heading3"],
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#065f46"),
        spaceBefore=8,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        "Body",
        parent=styles["Normal"],
        fontSize=9.2,
        leading=13,
        textColor=colors.HexColor("#1e293b"),
    )
    warn_style = ParagraphStyle(
        "Warn",
        parent=styles["Normal"],
        fontSize=8.8,
        leading=12.5,
        textColor=colors.HexColor("#92400e"),
    )

    story: List[Any] = []
    story.append(Paragraph("CONSULTANT AI — MIRZAOBOD DISTRICT INVESTMENT PASSPORT", title_style))
    story.append(
        Paragraph(
            f"Jurisdiction: {data['jurisdiction']} | Generated: {data['generated_at']} | "
            f"Verification Tag: {data['verification_tag'].upper()}",
            sub_style,
        )
    )

    summary_table = Table(
        [
            ["Project Name", Paragraph(data["project_name"], body_style)],
            ["Investment Sector", Paragraph(data["sector"], body_style)],
            ["Estimated Investment", Paragraph(data["estimated_investment_amount"], body_style)],
            ["Data Source / Reference", Paragraph(data["source_reference"], body_style)],
        ],
        colWidths=[48 * mm, 128 * mm],
    )
    summary_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#ecfdf5")),
                ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#072219")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#a7f3d0")),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#d1fae5")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(summary_table)
    story.append(Spacer(1, 6))

    def add_section(heading: str, lines: List[str], style=body_style):
        story.append(Paragraph(heading, sec_style))
        for line in lines:
            safe_line = line.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            story.append(Paragraph(f"• {safe_line}", style))

    add_section("1. Project Description", [data["description"]])
    add_section(
        "2. Available Land & Vacant Buildings (Verified Registry)",
        [data["land_or_building_summary"], *data["verified_land_plots"], *data["verified_buildings"]],
    )
    add_section(
        "3. Raw Material & Workforce Information",
        [data["raw_materials_info"], *data["verified_district_resources"]],
    )
    add_section("4. Infrastructure & Utilities", [data["infrastructure_info"]])
    add_section(
        "5. Verified Financing & Incentives",
        [data["financing_summary"], *data["verified_incentives"]],
    )
    add_section(
        "6. Financial Estimates (Explicit Assumptions — Distinguished From Verified Facts)",
        data["financial_estimates"],
        style=warn_style,
    )
    add_section("7. Risks & Missing Information", data["risks_and_missing_info"], style=warn_style)
    add_section("8. Responsible District Contact Details", [data["contact_details"]])

    doc.build(story)
    return buffer.getvalue()
