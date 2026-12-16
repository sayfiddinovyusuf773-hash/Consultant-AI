from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api import (
    admin_analytics,
    ai,
    analytics,
    audit,
    auth,
    inquiries,
    management,
    passport,
    pro_analytics,
    public_data,
    qr,
    reports,
    sectors,
)
from app.core.config import settings
from app.services.init_db import initialize_database


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.validate_production_security()
    initialize_database()
    yield


enable_api_docs = (not settings.is_production) and settings.DEBUG

app = FastAPI(
    title=settings.APP_NAME,
    description="Dedicated AI-powered investment consulting platform exclusively for Mirzaobod District, Sirdaryo Region, Uzbekistan.",
    version="1.0.0",
    docs_url="/docs" if enable_api_docs else None,
    redoc_url="/redoc" if enable_api_docs else None,
    openapi_url="/openapi.json" if enable_api_docs else None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(public_data.router)
app.include_router(pro_analytics.router)
app.include_router(sectors.router)
app.include_router(management.router)
app.include_router(ai.router)
app.include_router(passport.router)
app.include_router(inquiries.router)
app.include_router(qr.router)
app.include_router(analytics.router)
app.include_router(admin_analytics.router)
app.include_router(reports.router)
app.include_router(audit.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "platform": settings.APP_NAME,
        "jurisdiction": "Mirzaobod District, Sirdaryo Region, Uzbekistan",
    }


FRONTEND_DIST_DIR = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
FRONTEND_INDEX_FILE = FRONTEND_DIST_DIR / "index.html"

if (FRONTEND_DIST_DIR / "assets").is_dir():
    app.mount(
        "/assets",
        StaticFiles(directory=str(FRONTEND_DIST_DIR / "assets")),
        name="frontend-assets",
    )

if FRONTEND_INDEX_FILE.is_file():

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        if not enable_api_docs and full_path in {
            "docs",
            "docs/oauth2-redirect",
            "redoc",
            "openapi.json",
        }:
            raise HTTPException(status_code=404, detail="Not Found")

        dist_root = FRONTEND_DIST_DIR.resolve()
        if full_path:
            candidate = (FRONTEND_DIST_DIR / full_path).resolve()
            if candidate.is_relative_to(dist_root) and candidate.is_file():
                return FileResponse(candidate)

        return FileResponse(FRONTEND_INDEX_FILE)
