import os
from io import BytesIO
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

TEST_DB_PATH = Path(__file__).resolve().parent / "test_mirzaobod.db"
if TEST_DB_PATH.exists():
    TEST_DB_PATH.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"
os.environ["AI_PROVIDER"] = "none"
os.environ["AI_API_KEY"] = ""

from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.services.init_db import initialize_database


engine = create_engine(
    f"sqlite:///{TEST_DB_PATH.as_posix()}",
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="module")
def client():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    initialize_database(db, target_engine=engine)
    db.close()
    with TestClient(app) as c:
        yield c
    if TEST_DB_PATH.exists():
        try:
            TEST_DB_PATH.unlink()
        except OSError:
            pass


def _login(client: TestClient, email: str, password: str) -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def test_health_and_honest_initial_overview(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert "Mirzaobod" in res.json()["jurisdiction"]

    ov = client.get("/api/public/overview")
    assert ov.status_code == 200
    data = ov.json()
    assert data["ai_provider_configured"] is False
    assert data["verified_counts"]["opportunities"] == 0
    assert len(data["indicators"]) == 4

    econ = client.get("/api/public/economy-dashboard")
    assert econ.status_code == 200
    econ_data = econ.json()
    assert econ_data["center_metric"]["has_verified_data"] is False
    assert len(econ_data["pillars"]) == 4


def test_rbac_approval_archive_and_property_guard(client: TestClient):
    emp_token = _login(client, settings.BOOTSTRAP_EMPLOYEE_EMAIL, settings.BOOTSTRAP_EMPLOYEE_PASSWORD)
    admin_token = _login(client, settings.BOOTSTRAP_ADMIN_EMAIL, settings.BOOTSTRAP_ADMIN_PASSWORD)

    payload = {
        "sector": "Agro-processing",
        "title_uz": "Test meva quritish sexi",
        "title_ru": "Тестовый цех сушки фруктов",
        "title_en": "Test Fruit Dehydration Facility",
        "title_zh": "测试水果烘干加工厂",
        "description_uz": "Mirzaobod tumani uchun loyiha",
        "description_ru": "Проект для Мирзаабадского района",
        "description_en": "Verified test project scoped to Mirzaobod District.",
        "description_zh": "面向米尔扎阿巴德区的测试项目。",
        "estimated_investment_usd": 450000,
        "verification_status": "verified",
        "source_reference": "Internal Test Record #01",
    }

    create_res = client.post(
        "/api/manage/opportunities",
        json=payload,
        headers={"Authorization": f"Bearer {emp_token}"},
    )
    assert create_res.status_code == 201
    opp = create_res.json()
    assert opp["approval_status"] == "draft"
    assert opp["is_public"] is False

    # Employee submits
    sub_res = client.post(
        f"/api/manage/opportunities/{opp['id']}/workflow",
        json={"action": "submit"},
        headers={"Authorization": f"Bearer {emp_token}"},
    )
    assert sub_res.status_code == 200
    assert sub_res.json()["approval_status"] == "pending_approval"

    # Employee cannot approve or archive
    for act in ("approve", "archive"):
        forbid_res = client.post(
            f"/api/manage/opportunities/{opp['id']}/workflow",
            json={"action": act},
            headers={"Authorization": f"Bearer {emp_token}"},
        )
        assert forbid_res.status_code == 403

    # Admin approves
    app_res = client.post(
        f"/api/manage/opportunities/{opp['id']}/workflow",
        json={"action": "approve"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert app_res.status_code == 200
    assert app_res.json()["is_public"] is True

    # Revision history recorded
    hist = client.get(
        f"/api/manage/opportunities/{opp['id']}/history",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert hist.status_code == 200
    assert len(hist.json()) >= 3

    # Unverified land plot cannot be saved/published as "available"
    land_res = client.post(
        "/api/manage/land-plots",
        json={
            "code": "MRZ-UNV-01",
            "title_uz": "Yer",
            "title_ru": "Участок",
            "title_en": "Unverified Plot",
            "title_zh": "未核实地块",
            "location_mahalla": "Navroz",
            "area_hectares": 2.5,
            "zoning_type": "Industrial",
            "availability_status": "available",
            "verification_status": "pending_verification",
        },
        headers={"Authorization": f"Bearer {emp_token}"},
    )
    assert land_res.status_code == 201
    assert land_res.json()["availability_status"] == "pending_verification"


def test_project_views_ai_analytics_and_geography(client: TestClient):
    admin_token = _login(client, settings.BOOTSTRAP_ADMIN_EMAIL, settings.BOOTSTRAP_ADMIN_PASSWORD)
    opps = client.get("/api/public/opportunities").json()
    assert len(opps) >= 1
    opp_id = opps[0]["id"]

    # Record project views (one with unknown country, one with proxy country header)
    v1 = client.post(
        f"/api/public/opportunities/{opp_id}/view",
        json={"language": "en", "session_token": "sess-alpha"},
    )
    assert v1.status_code == 200
    v2 = client.post(
        f"/api/public/opportunities/{opp_id}/view",
        json={"language": "ru", "session_token": "sess-beta"},
        headers={"CF-IPCountry": "RU"},
    )
    assert v2.status_code == 200

    # Record page visits across languages & country header
    client.post(
        "/api/analytics/track-visit",
        json={"path": "/", "language": "uz", "session_token": "sess-alpha"},
    )
    client.post(
        "/api/analytics/track-visit",
        json={"path": "/opportunities", "language": "ru", "qr_source_slug": "mirzaobod-governor", "session_token": "sess-gamma"},
        headers={"CF-IPCountry": "UZ"},
    )

    # AI queries (UZ/EN/RU)
    for lang, q in [
        ("uz", "qishloq xo'jaligi agro"),
        ("en", "agro processing land"),
        ("ru", "инвестиции блокчейн"),
    ]:
        res = client.post(
            "/api/ai/consult",
            json={"question": q, "language": lang, "generate_passport_draft": True},
        )
        assert res.status_code == 200
        assert res.json()["provider_configured"] is False

    pv = client.get("/api/admin/project-views", headers={"Authorization": f"Bearer {admin_token}"})
    assert pv.status_code == 200
    assert pv.json()["projects"][0]["views"] >= 2

    geo = client.get("/api/admin/geography-language", headers={"Authorization": f"Bearer {admin_token}"})
    assert geo.status_code == 200
    geo_body = geo.json()
    assert geo_body["known_country_visits"] >= 1
    assert geo_body["unknown_country_visits"] >= 1

    ai_stats = client.get("/api/admin/ai-analytics", headers={"Authorization": f"Bearer {admin_token}"})
    assert ai_stats.status_code == 200
    assert ai_stats.json()["total_conversations"] >= 2


def test_qr_crm_workflow_dashboard_and_reports(client: TestClient):
    admin_token = _login(client, settings.BOOTSTRAP_ADMIN_EMAIL, settings.BOOTSTRAP_ADMIN_PASSWORD)
    emp_token = _login(client, settings.BOOTSTRAP_EMPLOYEE_EMAIL, settings.BOOTSTRAP_EMPLOYEE_PASSWORD)

    # QR tracking
    t1 = client.post(
        "/api/qr/track",
        json={"qr_slug": "mirzaobod-investment-deputy", "language": "uz", "session_token": "qr-s1"},
    )
    assert t1.status_code == 200
    t2 = client.post(
        "/api/qr/track",
        json={"qr_slug": "mirzaobod-investment-deputy", "language": "uz", "session_token": "qr-s1"},
        headers={"CF-IPCountry": "TR"},
    )
    assert t2.status_code == 200

    qr_stats = client.get("/api/admin/qr-analytics", headers={"Authorization": f"Bearer {admin_token}"})
    assert qr_stats.status_code == 200
    dep_qr = [q for q in qr_stats.json()["qrs"] if q["qr_slug"] == "mirzaobod-investment-deputy"][0]
    assert dep_qr["total_visits"] == 2
    assert dep_qr["unique_measurable_visits"] == 1

    # Inquiry CRM lifecycle
    inq = client.post(
        "/api/inquiries",
        data={
            "investor_name": "Investor CRM Test",
            "organization": "Anatolia Agro",
            "country": "Turkey",
            "email": "crm@example.com",
            "preferred_language": "en",
            "investment_amount_usd": "750000",
            "sector_interest": "Agro-processing",
            "qr_source_slug": "mirzaobod-investment-deputy",
            "message": "Interested in fruit dehydration facility in Mirzaobod.",
        },
    )
    assert inq.status_code == 201
    inq_id = inq.json()["id"]

    # Employee updates status and logs communication note
    upd = client.patch(
        f"/api/inquiries/{inq_id}",
        json={"status": "under_review", "history_note": "Initial dossier review started"},
        headers={"Authorization": f"Bearer {emp_token}"},
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "under_review"

    note = client.post(
        f"/api/inquiries/{inq_id}/notes",
        json={"note": "Sent response with verified site info", "status": "response_sent"},
        headers={"Authorization": f"Bearer {emp_token}"},
    )
    assert note.status_code == 200

    hist = client.get(f"/api/inquiries/{inq_id}/history", headers={"Authorization": f"Bearer {admin_token}"})
    assert hist.status_code == 200
    assert len(hist.json()) >= 3

    # Dashboard calculations
    dash = client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {admin_token}"})
    assert dash.status_code == 200
    d = dash.json()
    assert d["visits"]["total"] >= 2
    assert d["inquiries"]["pending"] >= 1
    assert d["ai"]["total_conversations"] >= 2

    # All 7 PDF & Excel reports
    report_types = [
        "qr_statistics",
        "investor_visits",
        "investment_projects",
        "most_viewed_projects",
        "investor_inquiries",
        "ai_question_analytics",
        "country_language",
    ]
    for rt in report_types:
        pdf_res = client.get(
            f"/api/admin/reports/export?report_type={rt}&format=pdf",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert pdf_res.status_code == 200
        assert pdf_res.content.startswith(b"%PDF")

        xlsx_res = client.get(
            f"/api/admin/reports/export?report_type={rt}&format=xlsx",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert xlsx_res.status_code == 200
        wb = load_workbook(BytesIO(xlsx_res.content))
        assert "Report" in wb.sheetnames


def test_pdf_passport_generation(client: TestClient):
    res = client.post(
        "/api/passport/generate",
        json={
            "language": "en",
            "custom_project_name": "Mirzaobod Cold Storage Concept",
            "custom_sector": "Logistics",
            "custom_estimated_investment_usd": 300000,
            "include_financial_estimates": True,
            "assumed_equity_ratio_pct": 50,
            "assumed_payback_years": 4.0,
        },
    )
    assert res.status_code == 200
    assert res.content.startswith(b"%PDF")


def test_eleven_sectors_and_qr_auto_assignment(client: TestClient):
    admin_token = _login(client, settings.BOOTSTRAP_ADMIN_EMAIL, settings.BOOTSTRAP_ADMIN_PASSWORD)
    emp_token = _login(client, settings.BOOTSTRAP_EMPLOYEE_EMAIL, settings.BOOTSTRAP_EMPLOYEE_PASSWORD)

    sec_list = client.get("/api/public/sectors")
    assert sec_list.status_code == 200
    sectors = sec_list.json()
    assert len(sectors) == 11

    detail = client.get(f"/api/public/sectors/{sectors[0]['slug']}")
    assert detail.status_code == 200
    assert detail.json()["sector"]["slug"] == sectors[0]["slug"]

    # Assign responsible employee to Investment Deputy QR
    me_emp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {emp_token}"}).json()
    qr_upd = client.patch(
        "/api/qr/mirzaobod-investment-deputy",
        json={"responsible_employee_id": me_emp["id"]},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert qr_upd.status_code == 200
    assert qr_upd.json()["responsible_employee_id"] == me_emp["id"]

    # Inquiry submitted via that QR is automatically assigned to that employee
    inq = client.post(
        "/api/inquiries",
        data={
            "investor_name": "QR Routed Investor",
            "email": "qr-route@example.com",
            "preferred_language": "uz",
            "qr_source_slug": "mirzaobod-investment-deputy",
            "message": "Mirzaobod qishloq xo'jaligi bo'yicha murojaat.",
        },
    )
    assert inq.status_code == 201
    assert inq.json()["assigned_to_id"] == me_emp["id"]
    assert inq.json()["status"] == "assigned"

    # Localized UZ/EN/RU reports export cleanly
    for lang in ("uz", "en", "ru"):
        r_pdf = client.get(
            f"/api/admin/reports/export?report_type=qr_statistics&format=pdf&language={lang}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert r_pdf.status_code == 200
        assert r_pdf.content.startswith(b"%PDF")


def test_pro_statistics_enterprises_territories_strategy_and_chart_pdf(client: TestClient):
    admin_token = _login(client, settings.BOOTSTRAP_ADMIN_EMAIL, settings.BOOTSTRAP_ADMIN_PASSWORD)
    emp_token = _login(client, settings.BOOTSTRAP_EMPLOYEE_EMAIL, settings.BOOTSTRAP_EMPLOYEE_PASSWORD)

    # 1. Time Series CRUD + RBAC + Approval Gate
    ts_payload = {
        "domain": "export_import",
        "metric_key": "agro_trade_balance",
        "year": 2025,
        "title_uz": "Agrosanoat eksporti va importi",
        "title_en": "Agro-industrial Export & Import",
        "title_ru": "Экспорт и импорт агропрома",
        "value": 12.5,
        "secondary_value": 4.2,
        "secondary_label_uz": "Import",
        "secondary_label_en": "Import",
        "secondary_label_ru": "Импорт",
        "unit": "million USD",
        "data_source": "Mirzaobod District Statistics Test Record",
        "verification_status": "verified",
    }
    ts_create = client.post(
        "/api/manage/time-series",
        json=ts_payload,
        headers={"Authorization": f"Bearer {emp_token}"},
    )
    assert ts_create.status_code == 201
    ts_id = ts_create.json()["id"]
    assert ts_create.json()["is_public"] is False

    # Not public yet
    assert client.get("/api/public/economy-series").json()["count"] == 0

    # Employee cannot approve -> 403
    forbid = client.post(
        f"/api/manage/time-series/{ts_id}/workflow",
        json={"action": "approve"},
        headers={"Authorization": f"Bearer {emp_token}"},
    )
    assert forbid.status_code == 403

    # Admin approves -> visible publicly
    app_ts = client.post(
        f"/api/manage/time-series/{ts_id}/workflow",
        json={"action": "approve"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert app_ts.status_code == 200
    assert client.get("/api/public/economy-series").json()["count"] == 1

    # Demography series
    demo_create = client.post(
        "/api/manage/time-series",
        json={
            "domain": "demography_population",
            "metric_key": "total_population",
            "year": 2025,
            "title_uz": "Tuman aholisi soni",
            "title_en": "District Population",
            "title_ru": "Численность населения района",
            "value": 78000,
            "unit": "residents",
            "data_source": "Mirzaobod Statistics Test",
            "verification_status": "verified",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert demo_create.status_code == 201
    client.post(
        f"/api/manage/time-series/{demo_create.json()['id']}/workflow",
        json={"action": "approve"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert len(client.get("/api/public/demography").json()["population_series"]) == 1

    # 2. Territory Profile
    tp = client.post(
        "/api/manage/territory-profiles",
        json={
            "code": "MRZ-MFY-01",
            "territory_type": "industrial_zone",
            "year": 2026,
            "name_uz": "Navro'z sanoat zonasi",
            "name_en": "Navroz Industrial Zone",
            "name_ru": "Промышленная зона Навруз",
            "population_count": 4500,
            "area_hectares": 35.0,
            "specialization_uz": "Qayta ishlash va logistika",
            "specialization_en": "Agro-processing & logistics",
            "specialization_ru": "Переработка и логистика",
            "data_source": "Mirzaobod Cadastre Test",
            "verification_status": "verified",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert tp.status_code == 201
    client.post(
        f"/api/manage/territory-profiles/{tp.json()['id']}/workflow",
        json={"action": "approve"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert client.get("/api/public/territory-profiles").json()["count"] == 1

    # 3. Enterprise (requires public_disclosure_approved=True)
    ent_private = client.post(
        "/api/manage/enterprises",
        json={
            "name": "Mirzaobod Agro Test LLC",
            "sector": "Agro-processing",
            "year": 2026,
            "activity_uz": "Meva quritish",
            "activity_en": "Fruit dehydration",
            "activity_ru": "Сушка фруктов",
            "public_disclosure_approved": True,
            "data_source": "Mirzaobod Registry Test",
            "verification_status": "verified",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert ent_private.status_code == 201
    client.post(
        f"/api/manage/enterprises/{ent_private.json()['id']}/workflow",
        json={"action": "approve"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert client.get("/api/public/enterprises").json()["count"] == 1

    # 4. Strategy 2030 Target
    st = client.post(
        "/api/manage/strategy-targets",
        json={
            "pillar_uz": "Sanoatlashtirish",
            "pillar_en": "Industrialization",
            "pillar_ru": "Индустриализация",
            "target_name_uz": "Qayta ishlash ulushini oshirish",
            "target_name_en": "Expand agro-processing share",
            "target_name_ru": "Увеличение доли переработки",
            "year": 2030,
            "baseline_year": 2025,
            "baseline_value": 20.0,
            "target_value": 55.0,
            "current_value": 24.0,
            "unit": "%",
            "data_source": "Mirzaobod Strategy Test",
            "verification_status": "verified",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert st.status_code == 201
    client.post(
        f"/api/manage/strategy-targets/{st.json()['id']}/workflow",
        json={"action": "approve"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert client.get("/api/public/strategy-2030").json()["count"] == 1

    # 5. Public Chart PDF Export (UZ/EN/RU)
    for lang in ("uz", "en", "ru"):
        pdf = client.get(f"/api/public/charts/export-pdf?domain=export_import&language={lang}")
        assert pdf.status_code == 200
        assert pdf.headers["content-type"] == "application/pdf"
        assert pdf.content.startswith(b"%PDF")

    # 6. AI Consultant indexes newly approved stats
    ai_res = client.post(
        "/api/ai/consult",
        json={"question": "export import Navroz strategy 2030", "language": "en"},
    )
    assert ai_res.status_code == 200
    ai_body = ai_res.json()
    assert len(ai_body["matched_time_series"]) >= 1
    assert len(ai_body["matched_territories"]) >= 1
    assert len(ai_body["matched_enterprises"]) >= 1
    assert len(ai_body["matched_strategy_targets"]) >= 1
