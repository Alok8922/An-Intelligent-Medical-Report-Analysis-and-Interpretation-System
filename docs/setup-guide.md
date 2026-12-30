# Setup guide

## Docker
- Install Docker Desktop.
- `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`)
- Change `SECRET_KEY` before use.
- `docker compose up --build`

## Local
Backend:
- Python 3.11+
- `cd backend`
- `python -m venv .venv`
- activate the environment
- `pip install -r requirements.txt`
- Set `DATABASE_URL` and other settings in `.env`
- `uvicorn app.main:app --reload`

Frontend:
- `cd frontend`
- `npm install`
- `npm run dev`

## OCR
For scanned PDFs and image OCR, install Tesseract on the host/container and set `OCR_ENABLED=true`. The baseline PDF OCR adapter needs page rendering to be enabled and verified before relying on scanned-document extraction; digital PDF text extraction is implemented. This is intentionally surfaced as a limitation rather than silently returning invented text.
