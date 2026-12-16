from sqlalchemy import inspect, text
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import get_password_hash
from app.models.models import DistrictIndicator, EconomicSector, LeadershipQR, User


DEFAULT_LEADERSHIP_QRS = [
    {
        "role_key": "district_governor",
        "role_title_uz": "Mirzaobod tumani hokimi",
        "role_title_ru": "Хоким Мирзаабадского района",
        "role_title_en": "District Governor (Hokim) of Mirzaobod",
        "role_title_zh": "米尔扎阿巴德区区长",
        "qr_slug": "mirzaobod-governor",
    },
    {
        "role_key": "first_deputy",
        "role_title_uz": "Tuman hokimining birinchi o'rinbosari",
        "role_title_ru": "Первый заместитель хокима района",
        "role_title_en": "First Deputy Governor of Mirzaobod",
        "role_title_zh": "米尔扎阿巴德区第一副区长",
        "qr_slug": "mirzaobod-first-deputy",
    },
    {
        "role_key": "investment_deputy",
        "role_title_uz": "Investitsiyalar bo'yicha hokim o'rinbosari",
        "role_title_ru": "Заместитель хокима по инвестициям",
        "role_title_en": "Deputy Governor Responsible for Investment",
        "role_title_zh": "米尔扎阿巴德区负责投资事务副区长",
        "qr_slug": "mirzaobod-investment-deputy",
    },
]

DEFAULT_INDICATOR_SLOTS = [
    {
        "indicator_key": "district_population",
        "label_uz": "Tuman aholisi (rasmiy tasdiqlanmoqda)",
        "label_ru": "Население района (ожидает официального подтверждения)",
        "label_en": "District Population",
        "label_zh": "区人口数量",
        "value_text": "Pending official verification",
        "unit": "residents",
        "data_source": "Mirzaobod District Statistics Department (awaiting verified entry)",
    },
    {
        "indicator_key": "industrial_zones_area",
        "label_uz": "Sanoat va investitsiya yerlari maydoni",
        "label_ru": "Площадь промышленных и инвестиционных земель",
        "label_en": "Allocated Investment Land Area",
        "label_zh": "已划拨投资用地面积",
        "value_text": "Pending official verification",
        "unit": "ha",
        "data_source": "Mirzaobod District Cadastre & Land Registry (awaiting verified entry)",
    },
    {
        "indicator_key": "workforce_reserve",
        "label_uz": "Mehnat resurslari salohiyati",
        "label_ru": "Трудовой потенциал района",
        "label_en": "Economically Active Workforce",
        "label_zh": "区劳动力资源规模",
        "value_text": "Pending official verification",
        "unit": "persons",
        "data_source": "Mirzaobod Employment & Labor Office (awaiting verified entry)",
    },
    {
        "indicator_key": "annual_agro_output",
        "label_uz": "Yillik qishloq xo'jaligi mahsulotlari hajmi",
        "label_ru": "Годовой объем сельхозпродукции",
        "label_en": "Annual Agricultural Output",
        "label_zh": "年度农业总产值",
        "value_text": "Pending official verification",
        "unit": "tons / UZS",
        "data_source": "Mirzaobod Agriculture Department (awaiting verified entry)",
    },
]

COLUMN_MIGRATIONS = {
    "investment_opportunities": [
        ("document_path", "VARCHAR(500)"),
        ("document_original_name", "VARCHAR(255)"),
        ("is_archived", "BOOLEAN NOT NULL DEFAULT 0"),
    ],
    "land_plots": [
        ("availability_status", "VARCHAR(32) NOT NULL DEFAULT 'pending_verification'"),
        ("document_path", "VARCHAR(500)"),
        ("document_original_name", "VARCHAR(255)"),
    ],
    "vacant_buildings": [
        ("availability_status", "VARCHAR(32) NOT NULL DEFAULT 'pending_verification'"),
        ("document_path", "VARCHAR(500)"),
        ("document_original_name", "VARCHAR(255)"),
    ],
    "district_resources": [
        ("responsible_employee_id", "VARCHAR(36)"),
    ],
    "incentive_programs": [
        ("responsible_employee_id", "VARCHAR(36)"),
    ],
    "local_demand_records": [
        ("responsible_employee_id", "VARCHAR(36)"),
    ],
    "qr_visit_events": [
        ("country", "VARCHAR(64) NOT NULL DEFAULT 'Unknown'"),
    ],
    "investor_inquiries": [
        ("country", "VARCHAR(64)"),
        ("investment_amount_usd", "FLOAT"),
    ],
    "page_visit_analytics": [
        ("country", "VARCHAR(64) NOT NULL DEFAULT 'Unknown'"),
        ("traffic_source", "VARCHAR(32) NOT NULL DEFAULT 'direct'"),
    ],
    "leadership_qrs": [
        ("responsible_employee_id", "VARCHAR(36)"),
    ],
}

DEFAULT_MIRZAOBOD_SECTORS = [
    {
        "slug": "agriculture",
        "display_order": "01",
        "icon_name": "Sprout",
        "name_uz": "Qishloq xo'jaligi",
        "name_en": "Agriculture",
        "name_ru": "Сельское хозяйство",
        "overview_uz": "Mirzaobod tumani qishloq xo'jaligi yo'nalishi uchun rasmiy investitsiya profili. Faqat tuman bo'yicha tasdiqlangan ko'rsatkichlar e'lon qilinadi.",
        "overview_en": "Official investment profile for the Agriculture sector in Mirzaobod District. Only district-verified figures are published.",
        "overview_ru": "Официальный инвестиционный профиль аграрного сектора Мирзаабадского района. Публикуются только подтвержденные данные района.",
    },
    {
        "slug": "fruit-vegetable-processing",
        "display_order": "02",
        "icon_name": "PackageCheck",
        "name_uz": "Meva-sabzavotni qayta ishlash",
        "name_en": "Fruit & Vegetable Processing",
        "name_ru": "Переработка плодоовощной продукции",
        "overview_uz": "Mirzaobod tumanida meva-sabzavot mahsulotlarini quritish, saralash, muzlatish va qayta ishlash loyihalari uchun soha profili.",
        "overview_en": "Sector profile for fruit and vegetable dehydration, sorting, cold storage, and food processing in Mirzaobod District.",
        "overview_ru": "Профиль сектора сушки, сортировки, заморозки и переработки плодоовощной продукции в Мирзаабадском районе.",
    },
    {
        "slug": "livestock",
        "display_order": "03",
        "icon_name": "Beef",
        "name_uz": "Chorvachilik",
        "name_en": "Livestock",
        "name_ru": "Животноводство",
        "overview_uz": "Mirzaobod tumani chorvachilik, sut va go'sht mahsulotlarini qayta ishlash hamda ozuqa bazasi yo'nalishi.",
        "overview_en": "Sector profile for livestock farming, dairy and meat processing, and feed production in Mirzaobod District.",
        "overview_ru": "Профиль сектора животноводства, переработки молока и мяса, а также кормовой базы в Мирзаабадском районе.",
    },
    {
        "slug": "fisheries",
        "display_order": "04",
        "icon_name": "Fish",
        "name_uz": "Baliqchilik",
        "name_en": "Fisheries & Aquaculture",
        "name_ru": "Рыбоводство",
        "overview_uz": "Mirzaobod tumanida intensiv baliqchilik xo'jaliklari va suv resurslaridan foydalanish loyihalari profili.",
        "overview_en": "Sector profile for intensive aquaculture and fish processing investments in Mirzaobod District.",
        "overview_ru": "Профиль сектора интенсивного рыбоводства и переработки рыбной продукции в Мирзаабадском районе.",
    },
    {
        "slug": "industry-manufacturing",
        "display_order": "05",
        "icon_name": "Factory",
        "name_uz": "Sanoat va ishlab chiqarish",
        "name_en": "Industry & Manufacturing",
        "name_ru": "Промышленность и производство",
        "overview_uz": "Mirzaobod tumani sanoat zonalari, ishlab chiqarish quvvatlari va mahalliylashtirish loyihalari yo'nalishi.",
        "overview_en": "Industrial zones, manufacturing facilities, and import-substitution production profile in Mirzaobod District.",
        "overview_ru": "Промышленные зоны, производственные площадки и проекты локализации в Мирзаабадском районе.",
    },
    {
        "slug": "construction-materials",
        "display_order": "06",
        "icon_name": "Blocks",
        "name_uz": "Qurilish materiallari",
        "name_en": "Construction Materials",
        "name_ru": "Строительные материалы",
        "overview_uz": "Mirzaobod tumanida qurilish materiallari ishlab chiqarish, mahalliy talab va xomashyo bazasi profili.",
        "overview_en": "Construction materials manufacturing, local procurement demand, and mineral supply profile in Mirzaobod District.",
        "overview_ru": "Профиль производства строительных материалов, локального спроса и сырьевой базы Мирзаабадского района.",
    },
    {
        "slug": "logistics-transport",
        "display_order": "07",
        "icon_name": "Truck",
        "name_uz": "Logistika va transport",
        "name_en": "Logistics & Transport",
        "name_ru": "Логистика и транспорт",
        "overview_uz": "Mirzaobod tumanining transport-logistika markazlari, omborxona infratuzilmasi va tranzit salohiyati profili.",
        "overview_en": "Transport, warehousing, cold-chain logistics, and distribution hub profile in Mirzaobod District.",
        "overview_ru": "Профиль транспортно-логистических центров и складской инфраструктуры Мирзаабадского района.",
    },
    {
        "slug": "energy-renewables",
        "display_order": "08",
        "icon_name": "Sun",
        "name_uz": "Energetika va qayta tiklanuvchi energiya",
        "name_en": "Energy & Renewables",
        "name_ru": "Энергетика и ВИЭ",
        "overview_uz": "Mirzaobod tumanida quyosh energiyasi, energiya samaradorligi va sanoat elektr infratuzilmasi yo'nalishi.",
        "overview_en": "Solar energy, industrial power infrastructure, and renewable energy investment profile in Mirzaobod District.",
        "overview_ru": "Профиль солнечной энергетики, энергоэффективности и сетевой инфраструктуры Мирзаабадского района.",
    },
    {
        "slug": "tourism-services",
        "display_order": "09",
        "icon_name": "Compass",
        "name_uz": "Turizm va xizmat ko'rsatish",
        "name_en": "Tourism & Services",
        "name_ru": "Туризм и услуги",
        "overview_uz": "Mirzaobod tumanida agro-turizm, yo'lbo'yi servis majmualari va tijorat xizmatlari yo'nalishi.",
        "overview_en": "Agro-tourism, roadside hospitality, and commercial service infrastructure profile in Mirzaobod District.",
        "overview_ru": "Профиль агротуризма, придорожного сервиса и коммерческих услуг в Мирзаабадском районе.",
    },
    {
        "slug": "education-hr",
        "display_order": "10",
        "icon_name": "GraduationCap",
        "name_uz": "Ta'lim va inson resurslari",
        "name_en": "Education & Human Resources",
        "name_ru": "Образование и трудовые ресурсы",
        "overview_uz": "Mirzaobod tumanida kasb-hunar ta'limi, xususiy ta'lim markazlari va kadrlar tayyorlash salohiyati.",
        "overview_en": "Vocational training, private education centers, and workforce development profile in Mirzaobod District.",
        "overview_ru": "Профиль профессионального образования, частных учебных центров и кадрового потенциала Мирзаабадского района.",
    },
    {
        "slug": "it-digital",
        "display_order": "11",
        "icon_name": "Cpu",
        "name_uz": "IT va raqamli texnologiyalar",
        "name_en": "IT & Digital Technologies",
        "name_ru": "IT и цифровые технологии",
        "overview_uz": "Mirzaobod tumanida IT-markazlar, raqamli xizmatlar, BPO va aqlli qishloq xo'jaligi texnologiyalari yo'nalishi.",
        "overview_en": "IT hubs, BPO services, digital infrastructure, and agritech deployment profile in Mirzaobod District.",
        "overview_ru": "Профиль IT-центров, BPO-услуг и цифровых агротехнологий в Мирзаабадском районе.",
    },
]


def ensure_schema_migrations(target_engine) -> None:
    inspector = inspect(target_engine)
    existing_tables = set(inspector.get_table_names())
    with target_engine.begin() as conn:
        for table_name, cols in COLUMN_MIGRATIONS.items():
            if table_name not in existing_tables:
                continue
            existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
            for col_name, col_ddl in cols:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_ddl}"))


def initialize_database(db: Session | None = None, target_engine=None) -> None:
    eng = target_engine or (db.get_bind() if db is not None else engine)
    Base.metadata.create_all(bind=eng)
    ensure_schema_migrations(eng)

    own_session = db is None
    session = db or SessionLocal()
    try:
        if not session.query(User).filter(User.email == settings.BOOTSTRAP_ADMIN_EMAIL).first():
            session.add(
                User(
                    email=settings.BOOTSTRAP_ADMIN_EMAIL,
                    full_name="Mirzaobod Platform Administrator",
                    role="admin",
                    department="Mirzaobod District Hokimiyat — Platform Administration",
                    is_active=True,
                    hashed_password=get_password_hash(settings.BOOTSTRAP_ADMIN_PASSWORD),
                )
            )

        if not session.query(User).filter(User.email == settings.BOOTSTRAP_EMPLOYEE_EMAIL).first():
            session.add(
                User(
                    email=settings.BOOTSTRAP_EMPLOYEE_EMAIL,
                    full_name="Mirzaobod Investment Department Specialist",
                    role="employee",
                    department="Mirzaobod Investment & Foreign Trade Division",
                    is_active=True,
                    hashed_password=get_password_hash(settings.BOOTSTRAP_EMPLOYEE_PASSWORD),
                )
            )

        for qr_item in DEFAULT_LEADERSHIP_QRS:
            if not session.query(LeadershipQR).filter(LeadershipQR.role_key == qr_item["role_key"]).first():
                session.add(
                    LeadershipQR(
                        role_key=qr_item["role_key"],
                        role_title_uz=qr_item["role_title_uz"],
                        role_title_ru=qr_item["role_title_ru"],
                        role_title_en=qr_item["role_title_en"],
                        role_title_zh=qr_item["role_title_zh"],
                        official_name=None,
                        official_contact=None,
                        qr_slug=qr_item["qr_slug"],
                        is_active=True,
                    )
                )

        for ind in DEFAULT_INDICATOR_SLOTS:
            if not session.query(DistrictIndicator).filter(DistrictIndicator.indicator_key == ind["indicator_key"]).first():
                session.add(
                    DistrictIndicator(
                        indicator_key=ind["indicator_key"],
                        label_uz=ind["label_uz"],
                        label_ru=ind["label_ru"],
                        label_en=ind["label_en"],
                        label_zh=ind["label_zh"],
                        value_text=ind["value_text"],
                        unit=ind["unit"],
                        data_source=ind["data_source"],
                        verification_status="pending_verification",
                        approval_status="approved",
                        is_public=True,
                    )
                )

        # Ensure the 11 Mirzaobod Economic Sectors exist with honest pending verification state (no fake numbers)
        for sec in DEFAULT_MIRZAOBOD_SECTORS:
            if not session.query(EconomicSector).filter(EconomicSector.slug == sec["slug"]).first():
                session.add(
                    EconomicSector(
                        slug=sec["slug"],
                        display_order=sec["display_order"],
                        icon_name=sec["icon_name"],
                        name_uz=sec["name_uz"],
                        name_en=sec["name_en"],
                        name_ru=sec["name_ru"],
                        overview_uz=sec["overview_uz"],
                        overview_en=sec["overview_en"],
                        overview_ru=sec["overview_ru"],
                        statistics_json=[],
                        chart_data_json=[],
                        documents_json=[],
                        verification_status="pending_verification",
                        approval_status="approved",
                        is_public=True,
                        source_reference="Mirzaobod District Investment Registry (awaiting verified statistics)",
                    )
                )

        session.commit()
    finally:
        if own_session:
            session.close()


if __name__ == "__main__":
    initialize_database()
    print("Database initialized and migrated for CONSULTANT AI — Mirzaobod District.")
