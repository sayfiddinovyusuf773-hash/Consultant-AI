from abc import ABC, abstractmethod
from typing import Any, Dict, List
import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.models import (
    AIConsultationLog,
    DistrictEnterprise,
    DistrictIndicator,
    DistrictResource,
    EconomicSector,
    EconomicTimeSeries,
    IncentiveProgram,
    InvestmentOpportunity,
    LandPlot,
    LocalDemandRecord,
    Strategy2030Target,
    SuccessfulProject,
    TerritoryProfile,
    VacantBuilding,
)
from app.schemas.schemas import AIConsultRequest


DISCLAIMER_BY_LANG = {
    "uz": "Eslatma: Faqat Mirzaobod tumani bo'yicha tasdiqlangan ma'lumotlar ko'rsatiladi. Tasdiqlanmagan raqamlar yoki imtiyozlar to'qib chiqarilmaydi. Yetishmayotgan ma'lumotlar uchun mas'ul xodim bilan bog'laning.",
    "ru": "Примечание: Используются только подтвержденные данные по Мирзаабадскому району. Неподтвержденные показатели и льготы не выдумываются. По недостающим данным обратитесь к ответственному сотруднику.",
    "en": "Notice: Only verified records for Mirzaobod District are cited. Unverified statistics, land availability, or tax/credit terms are never invented. Contact the responsible employee for missing details.",
}

UNCONFIGURED_MSG_BY_LANG = {
    "uz": "Tashqi AI modeli (LLM provayderi) hozircha sozlanmagan. Shuning uchun tizim AI javobini taqlid qilmaydi, balki Mirzaobod tumanining tasdiqlangan ma'lumotlar bazasi bo'yicha aniq qidiruv va tahlil natijasini taqdim etadi.",
    "ru": "Внешний ИИ-провайдер (LLM) не настроен в конфигурации. Платформа не имитирует работу ИИ и предоставляет детерминированный поиск и анализ строго по подтвержденной базе данных Мирзаабадского района.",
    "en": "No external LLM AI provider is currently configured in environment settings. Rather than pretending AI generation is active, the platform performs transparent, verified database search and structured comparison strictly across Mirzaobod District records.",
}

CONTACT_GUIDANCE_BY_LANG = {
    "uz": "Tasdiqlanmagan yoki yetishmayotgan ma'lumotlar bo'yicha Mirzaobod tumani mas'ul xodimiga murojaat yuborish uchun 'Aloqa' bo'limidan foydalaning.",
    "ru": "Для уточнения отсутствующих подтвержденных данных направьте запрос ответственному сотруднику Мирзаабадского района через раздел «Контакты».",
    "en": "Where verified data is missing, please submit an inquiry via the Contact module to reach the Mirzaobod District responsible employee.",
}


def _loc(obj: Any, field: str, lang: str) -> str:
    return str(getattr(obj, f"{field}_{lang}", None) or getattr(obj, f"{field}_en", None) or "")


def search_verified_district_knowledge(db: Session, query: str, lang: str) -> Dict[str, Any]:
    terms = [t.strip().lower() for t in query.split() if len(t.strip()) >= 2]

    def matches(text_blob: str) -> bool:
        if not terms:
            return True
        low = text_blob.lower()
        return any(t in low for t in terms)

    opps = (
        db.query(InvestmentOpportunity)
        .filter(
            InvestmentOpportunity.approval_status == "approved",
            InvestmentOpportunity.is_public.is_(True),
            InvestmentOpportunity.is_archived.is_(False),
        )
        .all()
    )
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
    demands = (
        db.query(LocalDemandRecord)
        .filter(LocalDemandRecord.approval_status == "approved", LocalDemandRecord.is_public.is_(True))
        .all()
    )
    successful = (
        db.query(SuccessfulProject)
        .filter(
            SuccessfulProject.approval_status == "approved",
            SuccessfulProject.is_public.is_(True),
            SuccessfulProject.public_disclosure_approved.is_(True),
        )
        .all()
    )
    sectors_rows = (
        db.query(EconomicSector)
        .filter(EconomicSector.approval_status == "approved", EconomicSector.is_public.is_(True))
        .all()
    )
    matched_sectors = [
        {
            "slug": s.slug,
            "name": getattr(s, f"name_{lang}", None) or s.name_uz,
            "overview": getattr(s, f"overview_{lang}", None) or s.overview_uz,
            "verification_status": s.verification_status,
        }
        for s in sectors_rows
        if matches(f"{s.slug} {s.name_uz} {s.name_en} {s.name_ru} {s.overview_uz} {s.overview_en}")
    ]

    indicators = db.query(DistrictIndicator).filter(DistrictIndicator.is_public.is_(True)).all()

    matched_opps = [
        {
            "id": o.id,
            "title": _loc(o, "title", lang),
            "sector": o.sector,
            "estimated_investment_usd": o.estimated_investment_usd,
            "verification_status": o.verification_status,
            "land_or_building_ref": o.land_or_building_ref,
            "raw_materials_info": o.raw_materials_info,
            "source_reference": o.source_reference,
        }
        for o in opps
        if matches(f"{o.sector} {o.title_uz} {o.title_ru} {o.title_en} {o.title_zh} {o.description_en}")
    ] or [
        {
            "id": o.id,
            "title": _loc(o, "title", lang),
            "sector": o.sector,
            "estimated_investment_usd": o.estimated_investment_usd,
            "verification_status": o.verification_status,
            "land_or_building_ref": o.land_or_building_ref,
            "raw_materials_info": o.raw_materials_info,
            "source_reference": o.source_reference,
        }
        for o in opps[:5]
    ]

    matched_lands = [
        {
            "id": l.id,
            "code": l.code,
            "title": _loc(l, "title", lang),
            "mahalla": l.location_mahalla,
            "area_hectares": l.area_hectares,
            "zoning": l.zoning_type,
            "verification_status": l.verification_status,
        }
        for l in lands
        if matches(f"{l.code} {l.location_mahalla} {l.zoning_type} {l.title_uz} {l.title_ru} {l.title_en} {l.title_zh}")
    ] or [
        {
            "id": l.id,
            "code": l.code,
            "title": _loc(l, "title", lang),
            "mahalla": l.location_mahalla,
            "area_hectares": l.area_hectares,
            "zoning": l.zoning_type,
            "verification_status": l.verification_status,
        }
        for l in lands[:5]
    ]

    matched_buildings = [
        {
            "id": b.id,
            "code": b.code,
            "title": _loc(b, "title", lang),
            "mahalla": b.location_mahalla,
            "total_area_sqm": b.total_area_sqm,
            "verification_status": b.verification_status,
        }
        for b in buildings
        if matches(f"{b.code} {b.location_mahalla} {b.title_uz} {b.title_ru} {b.title_en} {b.title_zh}")
    ] or [
        {
            "id": b.id,
            "code": b.code,
            "title": _loc(b, "title", lang),
            "mahalla": b.location_mahalla,
            "total_area_sqm": b.total_area_sqm,
            "verification_status": b.verification_status,
        }
        for b in buildings[:5]
    ]

    matched_resources = [
        {
            "id": r.id,
            "category": r.category,
            "title": _loc(r, "title", lang),
            "volume": r.annual_volume_or_count,
            "unit": r.unit,
            "verification_status": r.verification_status,
        }
        for r in resources[:6]
    ]

    matched_incentives = [
        {
            "id": i.id,
            "category": i.category,
            "title": _loc(i, "title", lang),
            "terms": i.terms_summary,
            "verification_status": i.verification_status,
        }
        for i in incentives[:6]
    ]

    matched_demands = [
        {
            "id": d.id,
            "type": d.demand_type,
            "title": _loc(d, "title", lang),
            "aggregated_volume": d.aggregated_volume_or_value,
            "verification_status": d.verification_status,
        }
        for d in demands[:6]
    ]

    time_series_rows = (
        db.query(EconomicTimeSeries)
        .filter(EconomicTimeSeries.approval_status == "approved", EconomicTimeSeries.is_public.is_(True))
        .order_by(EconomicTimeSeries.year.desc())
        .all()
    )
    matched_time_series = [
        {
            "id": ts.id,
            "domain": ts.domain,
            "year": ts.year,
            "title": _loc(ts, "title", lang),
            "value": ts.value,
            "secondary_value": ts.secondary_value,
            "unit": ts.unit,
            "data_source": ts.data_source,
            "verification_status": ts.verification_status,
        }
        for ts in time_series_rows
        if matches(f"{ts.domain} {ts.metric_key} {ts.year} {ts.title_uz} {ts.title_en} {ts.title_ru}")
    ] or [
        {
            "id": ts.id,
            "domain": ts.domain,
            "year": ts.year,
            "title": _loc(ts, "title", lang),
            "value": ts.value,
            "secondary_value": ts.secondary_value,
            "unit": ts.unit,
            "data_source": ts.data_source,
            "verification_status": ts.verification_status,
        }
        for ts in time_series_rows[:6]
    ]

    territory_rows = (
        db.query(TerritoryProfile)
        .filter(TerritoryProfile.approval_status == "approved", TerritoryProfile.is_public.is_(True))
        .all()
    )
    matched_territories = [
        {
            "id": tp.id,
            "code": tp.code,
            "type": tp.territory_type,
            "name": _loc(tp, "name", lang),
            "population_count": tp.population_count,
            "area_hectares": tp.area_hectares,
            "specialization": _loc(tp, "specialization", lang),
            "data_source": tp.data_source,
            "verification_status": tp.verification_status,
        }
        for tp in territory_rows
        if matches(f"{tp.code} {tp.territory_type} {tp.name_uz} {tp.name_en} {tp.name_ru} {tp.specialization_en}")
    ] or [
        {
            "id": tp.id,
            "code": tp.code,
            "type": tp.territory_type,
            "name": _loc(tp, "name", lang),
            "population_count": tp.population_count,
            "area_hectares": tp.area_hectares,
            "specialization": _loc(tp, "specialization", lang),
            "data_source": tp.data_source,
            "verification_status": tp.verification_status,
        }
        for tp in territory_rows[:4]
    ]

    enterprise_rows = (
        db.query(DistrictEnterprise)
        .filter(
            DistrictEnterprise.approval_status == "approved",
            DistrictEnterprise.is_public.is_(True),
            DistrictEnterprise.public_disclosure_approved.is_(True),
        )
        .all()
    )
    matched_enterprises = [
        {
            "id": ent.id,
            "name": ent.name,
            "sector": ent.sector,
            "year": ent.year,
            "activity": _loc(ent, "activity", lang),
            "mahalla": ent.mahalla,
            "data_source": ent.data_source,
            "verification_status": ent.verification_status,
        }
        for ent in enterprise_rows
        if matches(f"{ent.name} {ent.sector} {ent.activity_uz} {ent.activity_en} {ent.activity_ru}")
    ] or [
        {
            "id": ent.id,
            "name": ent.name,
            "sector": ent.sector,
            "year": ent.year,
            "activity": _loc(ent, "activity", lang),
            "mahalla": ent.mahalla,
            "data_source": ent.data_source,
            "verification_status": ent.verification_status,
        }
        for ent in enterprise_rows[:4]
    ]

    strategy_rows = (
        db.query(Strategy2030Target)
        .filter(Strategy2030Target.approval_status == "approved", Strategy2030Target.is_public.is_(True))
        .all()
    )
    matched_strategy = [
        {
            "id": st.id,
            "pillar": _loc(st, "pillar", lang),
            "target_name": _loc(st, "target_name", lang),
            "year": st.year,
            "baseline_value": st.baseline_value,
            "target_value": st.target_value,
            "current_value": st.current_value,
            "unit": st.unit,
            "data_source": st.data_source,
            "verification_status": st.verification_status,
        }
        for st in strategy_rows
        if matches(f"{st.pillar_uz} {st.pillar_en} {st.target_name_uz} {st.target_name_en} {st.target_name_ru}")
    ] or [
        {
            "id": st.id,
            "pillar": _loc(st, "pillar", lang),
            "target_name": _loc(st, "target_name", lang),
            "year": st.year,
            "baseline_value": st.baseline_value,
            "target_value": st.target_value,
            "current_value": st.current_value,
            "unit": st.unit,
            "data_source": st.data_source,
            "verification_status": st.verification_status,
        }
        for st in strategy_rows[:4]
    ]

    missing_gaps: List[str] = []
    if not opps:
        missing_gaps.append("Approved investment opportunities catalog is currently empty.")
    if not lands:
        missing_gaps.append("No approved public land plots are currently published.")
    if not buildings:
        missing_gaps.append("No approved vacant buildings are currently published.")
    if not resources:
        missing_gaps.append("No approved raw material or workforce resource records are published yet.")
    if not incentives:
        missing_gaps.append("No verified tax benefits or bank financing programs are published yet.")
    if not demands:
        missing_gaps.append("No aggregated local demand / procurement records are published yet.")
    if not successful:
        missing_gaps.append("No publicly disclosed successful projects are published yet.")
    if not time_series_rows:
        missing_gaps.append("No approved multi-year economic or demographic time-series records are published yet.")
    if not territory_rows:
        missing_gaps.append("No approved territory/mahalla profiles are published yet.")
    if not enterprise_rows:
        missing_gaps.append("No publicly disclosed district enterprise profiles are published yet.")
    if not strategy_rows:
        missing_gaps.append("No approved Strategy 2030 target records are published yet.")

    return {
        "counts": {
            "sectors": len(sectors_rows),
            "opportunities": len(opps),
            "land_plots": len(lands),
            "vacant_buildings": len(buildings),
            "resources": len(resources),
            "incentives": len(incentives),
            "local_demand": len(demands),
            "successful_projects": len(successful),
            "time_series": len(time_series_rows),
            "territory_profiles": len(territory_rows),
            "enterprises": len(enterprise_rows),
            "strategy_targets": len(strategy_rows),
        },
        "sectors": matched_sectors,
        "opportunities": matched_opps,
        "land_plots": matched_lands,
        "vacant_buildings": matched_buildings,
        "resources": matched_resources,
        "incentives": matched_incentives,
        "local_demand": matched_demands,
        "time_series": matched_time_series,
        "territory_profiles": matched_territories,
        "enterprises": matched_enterprises,
        "strategy_targets": matched_strategy,
        "indicators": [
            {
                "key": ind.indicator_key,
                "label": _loc(ind, "label", lang),
                "value": ind.value_text,
                "unit": ind.unit,
                "status": ind.verification_status,
            }
            for ind in indicators
        ],
        "missing_gaps": missing_gaps,
    }


class BaseAIProvider(ABC):
    name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        raise NotImplementedError

    @abstractmethod
    async def generate_grounded_reply(
        self, req: AIConsultRequest, context: Dict[str, Any]
    ) -> str:
        raise NotImplementedError


class UnconfiguredAIProvider(BaseAIProvider):
    name = "none"

    def is_configured(self) -> bool:
        return False

    async def generate_grounded_reply(
        self, req: AIConsultRequest, context: Dict[str, Any]
    ) -> str:
        lang = req.language
        counts = context["counts"]
        lines = [
            UNCONFIGURED_MSG_BY_LANG[lang],
            "",
            f"Mirzaobod ({lang.upper()}): "
            f"{counts['sectors']} sectors, "
            f"{counts['opportunities']} opportunities, "
            f"{counts['land_plots']} land plots, "
            f"{counts['vacant_buildings']} vacant buildings, "
            f"{counts['resources']} resources, "
            f"{counts['incentives']} incentives, "
            f"{counts['local_demand']} demand records.",
        ]

        if context.get("sectors"):
            lines.append("")
            for s in context["sectors"][:3]:
                lines.append(f"- [{s['slug']}] {s['name']} ({s['verification_status']}): {s['overview']}")

        if context.get("time_series"):
            lines.append("")
            lines.append("Verified Economic & Demographic Series:")
            for ts in context["time_series"][:4]:
                lines.append(f"- [{ts['year']}] {ts['title']}: {ts['value']} {ts['unit']} (source: {ts['data_source']})")

        if context.get("territory_profiles"):
            lines.append("")
            lines.append("Matched Territory Profiles:")
            for tp in context["territory_profiles"][:4]:
                lines.append(f"- [{tp['code']}] {tp['name']} ({tp['type']}): {tp['specialization']}")

        if context.get("strategy_targets"):
            lines.append("")
            lines.append("Strategy 2030 Targets:")
            for st in context["strategy_targets"][:4]:
                lines.append(f"- [{st['year']}] {st['target_name']}: target {st['target_value']} {st['unit']}")

        if context["opportunities"]:
            lines.append("")
            lines.append("Matched Investment Opportunities:")
            for o in context["opportunities"][:4]:
                amt = f"${o['estimated_investment_usd']:,.0f}" if o["estimated_investment_usd"] else "Amount pending"
                lines.append(f"- {o['title']} ({o['sector']}, {amt}, status: {o['verification_status']})")

        if context["land_plots"]:
            lines.append("")
            lines.append("Matched Land Plots:")
            for l in context["land_plots"][:4]:
                lines.append(f"- [{l['code']}] {l['title']} — {l['mahalla']} ({l['area_hectares'] or 'N/A'} ha)")

        if context["missing_gaps"]:
            lines.append("")
            lines.append("Missing / Unverified Data Gaps:")
            for g in context["missing_gaps"]:
                lines.append(f"- {g}")

        lines.append("")
        lines.append(CONTACT_GUIDANCE_BY_LANG[lang])
        return "\n".join(lines)


class GeminiAIProvider(BaseAIProvider):
    name = "gemini"

    def is_configured(self) -> bool:
        return bool(settings.AI_API_KEY and settings.AI_MODEL)

    async def generate_grounded_reply(
        self, req: AIConsultRequest, context: Dict[str, Any]
    ) -> str:
        system_instruction = (
            "You are CONSULTANT AI exclusively for Mirzaobod District, Sirdaryo Region, Uzbekistan. "
            f"Respond ONLY in language code '{req.language}' (uz=Uzbek, ru=Russian, en=English, zh=Chinese). "
            "STRICT RULES: Use ONLY the verified JSON context provided. NEVER invent district statistics, "
            "land availability, tax incentives, or bank credit terms. Clearly distinguish VERIFIED FACTS from ESTIMATES. "
            "Whenever requested data is missing, explicitly state it is unavailable and instruct the investor "
            "to contact the Mirzaobod District responsible employee via the platform inquiry form."
        )
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{settings.AI_MODEL}:generateContent?key={settings.AI_API_KEY}"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_instruction}]},
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {
                            "text": (
                                f"Investor question: {req.question}\n\n"
                                f"Verified Mirzaobod Database Context:\n{context}"
                            )
                        }
                    ],
                }
            ],
            "generationConfig": {"temperature": 0.1},
        }
        async with httpx.AsyncClient(timeout=settings.AI_TIMEOUT_SECONDS) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                return "".join(p.get("text", "") for p in parts).strip()
        return await UnconfiguredAIProvider().generate_grounded_reply(req, context)


class OpenAICompatibleAIProvider(BaseAIProvider):
    name = "openai_compatible"

    def is_configured(self) -> bool:
        return bool(settings.AI_API_KEY and settings.AI_MODEL and settings.AI_BASE_URL)

    async def generate_grounded_reply(
        self, req: AIConsultRequest, context: Dict[str, Any]
    ) -> str:
        base_url = settings.AI_BASE_URL.rstrip("/")
        url = f"{base_url}/chat/completions"
        system_prompt = (
            "You are CONSULTANT AI exclusively for Mirzaobod District, Sirdaryo Region, Uzbekistan. "
            f"Respond ONLY in language '{req.language}'. Never invent statistics, land plots, credit terms, or tax benefits. "
            "Cite only verified database context and advise contacting the responsible employee for missing data."
        )
        headers = {
            "Authorization": f"Bearer {settings.AI_API_KEY}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": settings.AI_MODEL,
            "temperature": 0.1,
            "messages": [
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": f"Question: {req.question}\n\nVerified Context:\n{context}",
                },
            ],
        }
        async with httpx.AsyncClient(timeout=settings.AI_TIMEOUT_SECONDS) as client:
            resp = await client.post(url, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"].strip()


def get_ai_provider() -> BaseAIProvider:
    provider_key = settings.AI_PROVIDER.strip().lower()
    if provider_key == "gemini":
        provider = GeminiAIProvider()
        if provider.is_configured():
            return provider
    elif provider_key == "openai_compatible":
        provider = OpenAICompatibleAIProvider()
        if provider.is_configured():
            return provider
    return UnconfiguredAIProvider()


async def run_ai_consultation(db: Session, req: AIConsultRequest) -> Dict[str, Any]:
    context = search_verified_district_knowledge(db, req.question, req.language)
    provider = get_ai_provider()
    provider_configured = provider.is_configured()

    comparison: List[Dict[str, Any]] = []
    if req.compare_opportunity_ids:
        selected = (
            db.query(InvestmentOpportunity)
            .filter(
                InvestmentOpportunity.id.in_(req.compare_opportunity_ids),
                InvestmentOpportunity.approval_status == "approved",
                InvestmentOpportunity.is_public.is_(True),
            )
            .all()
        )
        for o in selected:
            comparison.append(
                {
                    "id": o.id,
                    "title": _loc(o, "title", req.language),
                    "sector": o.sector,
                    "estimated_investment_usd": o.estimated_investment_usd,
                    "land_or_building_ref": o.land_or_building_ref or "Pending assignment",
                    "infrastructure_info": o.infrastructure_info or "Pending verification",
                    "verification_status": o.verification_status,
                }
            )

    passport_draft = None
    if req.generate_passport_draft:
        first_opp = context["opportunities"][0] if context["opportunities"] else None
        passport_draft = {
            "jurisdiction": "Mirzaobod District, Sirdaryo Region",
            "project_name": first_opp["title"] if first_opp else "Mirzaobod Custom Concept",
            "sector": first_opp["sector"] if first_opp else "Requires classification",
            "estimated_investment_usd": first_opp["estimated_investment_usd"] if first_opp else None,
            "verified_land_count": len(context["land_plots"]),
            "verified_building_count": len(context["vacant_buildings"]),
            "missing_gaps": context["missing_gaps"],
        }

    try:
        answer_text = await provider.generate_grounded_reply(req, context)
        provider_error = None
    except Exception as exc:
        provider_configured = False
        provider_error = str(exc)
        answer_text = await UnconfiguredAIProvider().generate_grounded_reply(req, context)

    # Privacy-conscious aggregated AI consultation logging
    q_clean = " ".join(req.question.strip().split())
    q_norm = q_clean.lower()[:200]
    detected_sector = (
        context["opportunities"][0]["sector"]
        if context["opportunities"]
        else None
    )
    resource_keywords = {
        "land": "Land Plots",
        "yer": "Land Plots",
        "земл": "Land Plots",
        "土地": "Land Plots",
        "building": "Vacant Buildings",
        "bino": "Vacant Buildings",
        "здан": "Vacant Buildings",
        "建筑": "Vacant Buildings",
        "agro": "Agricultural Resources",
        "qishloq": "Agricultural Resources",
        "сельхоз": "Agricultural Resources",
        "农业": "Agricultural Resources",
        "tax": "Tax & Incentives",
        "soliq": "Tax & Incentives",
        "налог": "Tax & Incentives",
        "税": "Tax & Incentives",
        "credit": "Bank Financing",
        "kredit": "Bank Financing",
        "кредит": "Bank Financing",
        "贷款": "Bank Financing",
    }
    req_resource = None
    for kw, label in resource_keywords.items():
        if kw in q_norm:
            req_resource = label
            break

    has_verified = bool(
        context["opportunities"]
        or context["land_plots"]
        or context["vacant_buildings"]
        or context["resources"]
        or context["incentives"]
        or context["local_demand"]
        or context["time_series"]
        or context["territory_profiles"]
        or context["enterprises"]
        or context["strategy_targets"]
    )
    db.add(
        AIConsultationLog(
            normalized_question=q_norm,
            question_preview=q_clean[:180],
            language=req.language,
            detected_sector=detected_sector,
            requested_resource=req_resource,
            has_verified_answer=has_verified,
            provider_name=provider.name if provider_configured else "none",
        )
    )
    db.commit()

    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "language": req.language,
        "provider_name": provider.name,
        "provider_model": settings.AI_MODEL if provider_configured else None,
        "provider_configured": provider_configured,
        "provider_error": provider_error,
        "answer": answer_text,
        "disclaimer": DISCLAIMER_BY_LANG[req.language],
        "matched_opportunities": context["opportunities"],
        "matched_land_plots": context["land_plots"],
        "matched_buildings": context["vacant_buildings"],
        "matched_resources": context["resources"],
        "matched_incentives": context["incentives"],
        "matched_time_series": context["time_series"],
        "matched_territories": context["territory_profiles"],
        "matched_enterprises": context["enterprises"],
        "matched_strategy_targets": context["strategy_targets"],
        "comparison": comparison,
        "passport_draft": passport_draft,
        "missing_gaps": context["missing_gaps"],
    }
