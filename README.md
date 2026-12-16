# CONSULTANT AI — Mirzaobod District Investment Platform

Dedicated AI-powered investment consulting platform built exclusively for **Mirzaobod District, Sirdaryo Region, Republic of Uzbekistan**.

## Core Architecture & Principles
- **Single-District Scope:** Strictly dedicated to Mirzaobod District (no multi-district or nationwide dilution).
- **Zero Fabricated Data:** Does not invent district statistics, land availability, tax benefits, bank credit terms, or leadership personal contacts. Missing data is transparently flagged with guidance to contact the responsible employee.
- **Approval Gate:** Employee submissions remain in `draft` / `pending_approval` until explicitly approved and published by an Administrator.
- **Privacy & Aggregation:** Local demand / tax / customs records are stored and displayed only at the district aggregate level; analytics use anonymized session hashes without raw IP persistence.
- **PostgreSQL-Ready Schema:** Local development uses SQLite (`consultant_ai_mirzaobod.db`), while SQLAlchemy models are built for direct PostgreSQL migration via `DATABASE_URL`.
- **Modular AI Provider:** Supports `none` (honest database-grounded deterministic mode), `gemini`, or `openai_compatible` configured in `.env`. Never pretends an external LLM is active when unconfigured.

## Technology Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons, Recharts, Leaflet (OpenStreetMap).
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic, ReportLab (PDF), `qrcode` + Pillow (PNG QR), `bcrypt` + JWT RBAC.

## Quick Setup (Windows PowerShell)

1. Copy `.env.example` to `.env` and adjust secrets / optional AI provider keys:
```powershell
Copy-Item .env.example .env
```

2. Initialize database & run backend tests:
```powershell
cd C:\Users\AliCom\Desktop\CONSULTANT_AI_MIRZAOBOD\backend
.\.venv\Scripts\python.exe -m app.services.init_db
.\.venv\Scripts\python.exe -m pytest -v
```

3. Start Backend (FastAPI):
```powershell
cd C:\Users\AliCom\Desktop\CONSULTANT_AI_MIRZAOBOD\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

4. Start Frontend (Vite):
```powershell
cd C:\Users\AliCom\Desktop\CONSULTANT_AI_MIRZAOBOD\frontend
npm.cmd run dev
```

## Local Development Bootstrap Accounts
Defined in `.env.example` (change before any shared or production deployment):
- **Admin:** `admin@mirzaobod-invest.uz` / `ChangeMeAdmin!2026`
- **Responsible Employee:** `employee@mirzaobod-invest.uz` / `ChangeMeEmployee!2026`
