from fastapi import FastAPI, Depends, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pathlib import Path
import uuid, shutil
from .config import settings
from .database import Base, engine, get_db
from .models import User, MedicalReport
from .schemas import RegisterIn, LoginIn, UserOut, ReportOut
from .security import hash_password, verify_password, create_token, current_user
from .services import ALLOWED, extract_text, classify, parse_parameters, summarize

Base.metadata.create_all(bind=engine)
app = FastAPI(title="AI-Based Medical Report Analysis API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in settings.cors_origins.split(",")], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
def health(): return {"status": "ok", "service": "medical-report-analyzer"}

@app.post("/api/auth/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first(): raise HTTPException(409, "Email already registered")
    user = User(email=data.email, full_name=data.full_name, password_hash=hash_password(data.password))
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": create_token(user.id), "token_type": "bearer", "user": UserOut.model_validate(user)}

@app.post("/api/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash): raise HTTPException(401, "Incorrect email or password")
    return {"access_token": create_token(user.id), "token_type": "bearer", "user": UserOut.model_validate(user)}

@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(current_user)): return user

@app.post("/api/reports", response_model=ReportOut)
async def upload_report(file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(current_user)):
    if file.content_type not in ALLOWED: raise HTTPException(415, "Only PDF, JPG and PNG files are accepted")
    raw = await file.read()
    if not raw: raise HTTPException(400, "Uploaded file is empty")
    if len(raw) > settings.max_upload_mb * 1024 * 1024: raise HTTPException(413, "File exceeds configured size limit")
    ext = Path(file.filename or "upload").suffix.lower()
    if ext not in {".pdf", ".jpg", ".jpeg", ".png"}: raise HTTPException(415, "File extension does not match supported formats")
    stored = f"{uuid.uuid4().hex}{ext}"
    path = Path(settings.upload_dir) / stored
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw)
    report = MedicalReport(user_id=user.id, original_name=(file.filename or "report")[:255], stored_name=stored, mime_type=file.content_type, status="processing")
    db.add(report); db.commit(); db.refresh(report)
    try:
        text = extract_text(path, file.content_type)
        category = classify(text)
        params = parse_parameters(text) if category == "laboratory" else []
        report.extracted_text = text
        report.category = category
        report.findings = summarize(text, category, params)
        report.status = "completed" if text.strip() else "needs_review"
        db.commit(); db.refresh(report)
    except Exception as exc:
        report.status = "failed"; report.error_message = str(exc)[:500]; db.commit()
        raise HTTPException(500, "Document processing failed. Please retry or use a clearer supported document.")
    return report

@app.get("/api/reports", response_model=list[ReportOut])
def list_reports(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return db.query(MedicalReport).filter(MedicalReport.user_id == user.id).order_by(MedicalReport.created_at.desc()).all()

@app.get("/api/reports/{report_id}", response_model=ReportOut)
def get_report(report_id: str, db: Session = Depends(get_db), user: User = Depends(current_user)):
    report = db.query(MedicalReport).filter(MedicalReport.id == report_id, MedicalReport.user_id == user.id).first()
    if not report: raise HTTPException(404, "Report not found")
    return report

@app.delete("/api/reports/{report_id}")
def delete_report(report_id: str, db: Session = Depends(get_db), user: User = Depends(current_user)):
    report = db.query(MedicalReport).filter(MedicalReport.id == report_id, MedicalReport.user_id == user.id).first()
    if not report: raise HTTPException(404, "Report not found")
    (Path(settings.upload_dir) / report.stored_name).unlink(missing_ok=True)
    db.delete(report); db.commit()
    return {"deleted": True}

@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db), user: User = Depends(current_user)):
    reports = db.query(MedicalReport).filter(MedicalReport.user_id == user.id).all()
    return {"total_reports": len(reports), "abnormal_findings": sum(r.findings.get("outside_range_count", 0) for r in reports), "pending": sum(r.status in {"uploaded", "processing"} for r in reports), "categories": {c: sum(r.category == c for r in reports) for c in ["laboratory","radiology","pathology","clinical","other"]}}

@app.post("/api/assistant/ask")
def ask(payload: dict, user: User = Depends(current_user), db: Session = Depends(get_db)):
    # Safe baseline: answer only from this user's extracted reports. No unsupported diagnosis.
    question = str(payload.get("question", "")).strip()
    if not question: raise HTTPException(400, "Question is required")
    reports = db.query(MedicalReport).filter(MedicalReport.user_id == user.id).all()
    terms = [w.lower() for w in question.split() if len(w) > 3]
    matches = []
    for r in reports:
        if any(t in r.extracted_text.lower() for t in terms):
            matches.append({"report": r.original_name, "category": r.category, "findings": r.findings})
    return {"answer": "I can provide a report-grounded explanation only when the relevant result is present and readable. This baseline assistant does not diagnose or recommend treatment.", "matched_reports": matches, "evidence": [], "limitations": ["LLM and curated medical RAG provider are not configured in this starter build."]}
