from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.schemas.schemas import AIConsultRequest
from app.services.ai_consultant import get_ai_provider, run_ai_consultation


router = APIRouter(prefix="/api/ai", tags=["CONSULTANT AI"])


@router.get("/status")
def get_ai_status():
    provider = get_ai_provider()
    return {
        "jurisdiction": "Mirzaobod District, Sirdaryo Region",
        "provider_name": provider.name,
        "provider_model": settings.AI_MODEL if provider.is_configured() else None,
        "provider_configured": provider.is_configured(),
        "supported_languages": ["uz", "en", "ru"],
        "mode": "llm_grounded" if provider.is_configured() else "database_grounded_deterministic",
    }


@router.post("/consult")
async def consult_ai(payload: AIConsultRequest, db: Session = Depends(get_db)):
    return await run_ai_consultation(db, payload)
