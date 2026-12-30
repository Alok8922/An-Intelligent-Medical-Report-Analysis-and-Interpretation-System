# AI-Based Medical Report Analysis

A research-oriented starter implementation for heterogeneous medical-document understanding.
It separates document extraction, deterministic validation, evidence retrieval, and LLM explanation.

## Important status
This repository is a functional development baseline, **not a clinically validated or production-certified medical device**. It does not diagnose, prescribe, or interpret original radiology images. Do not upload real patient data until you have completed a security/privacy review and configured compliant storage and services.

## Stack
- Frontend: React + Vite + TypeScript + Tailwind + Recharts
- Backend: FastAPI + SQLAlchemy + PostgreSQL + pgvector-ready schema
- Document processing: PyMuPDF, Pillow, Tesseract OCR (optional system dependency)
- AI: provider interface; optional OpenAI-compatible endpoint; retrieval interface
- Tests: Pytest and Vitest

## Quick start (Docker)
1. Copy `.env.example` to `.env` and set strong secrets.
2. Run `docker compose up --build`.
3. Frontend: http://localhost:5173
4. API docs: http://localhost:8000/docs

For local development, see `docs/setup-guide.md`.

## Current implementation
- JWT registration/login and user-scoped report APIs.
- PDF/image upload with file validation and processing status.
- Digital PDF text extraction; OCR fallback when Tesseract is installed.
- Basic category classification and conservative lab parameter extraction.
- Deterministic comparison to reference ranges explicitly present in the report.
- Report summary endpoint and a simple RAG retrieval service with citations from configured knowledge records.
- React dashboard, upload, report history, report detail, trends and assistant screens.
- Automated backend tests for core validation and parsing.

## Deliberate limitations
- The default AI provider is disabled unless configured.
- Medical knowledge ingestion and pgvector indexing require trusted source content and a deliberate ingestion process.
- The included parser is a baseline, not a universal parser for every laboratory layout.
- No model in this repository is validated for clinical use.
- Research metrics are not populated with fabricated values; run the documented evaluation against annotated data.

## Security checklist before deployment
Use TLS, managed secrets, private object storage, malware scanning, strict retention/deletion, backups, audit review, rate limiting, security headers, monitoring, DPDP/legal review, and a threat model. Use synthetic or properly authorized de-identified data for development.
