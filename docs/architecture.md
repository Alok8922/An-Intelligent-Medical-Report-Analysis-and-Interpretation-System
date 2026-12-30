# Architecture

Browser → React SPA → FastAPI → authentication + user-scoped report repository.
Upload processing pipeline: validation → secure file persistence → digital PDF text extraction / OCR adapter → category heuristic → structured extraction → deterministic reference-range validation → report persistence.

The AI layer is deliberately modular:
- `app/services.py`: document extraction and baseline classification.
- `app/validation.py`: deterministic range comparison.
- `app/rag.py`: evidence retrieval contract.
- `/api/assistant/ask`: conservative report-grounded baseline.

Production extension points: asynchronous job queue, object storage, antivirus scanning, OCR layout models, schema-based extraction, calibrated confidence, pgvector retrieval, provider-managed LLM, citation verifier, audit service, observability and deletion/retention workflows.
