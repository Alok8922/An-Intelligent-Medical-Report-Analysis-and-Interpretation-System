import re, uuid
from pathlib import Path
from typing import Any
import fitz
from PIL import Image
from .config import settings

ALLOWED = {"application/pdf", "image/jpeg", "image/png"}

def classify(text: str) -> str:
    t = text.lower()
    if any(x in t for x in ["impression:", "findings:", "radiologist", "ct scan", "mri"]): return "radiology"
    if any(x in t for x in ["specimen", "histopathology", "microscopic examination", "biopsy"]): return "pathology"
    if any(x in t for x in ["discharge summary", "chief complaint", "clinical history", "diagnosis"]): return "clinical"
    if any(x in t for x in ["hemoglobin", "haemoglobin", "platelet", "reference range", "serum"]): return "laboratory"
    return "other"

def extract_text(path: Path, mime: str) -> str:
    if mime == "application/pdf":
        doc = fitz.open(path)
        try:
            text = "\n".join(page.get_text("text") for page in doc)
            if text.strip(): return text
            if settings.ocr_enabled:
                import pytesseract
                pages = []
                for page in doc:
                    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                    image = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    pages.append(pytesseract.image_to_string(image))
                return "\n".join(pages)
            return ""
        finally:
            doc.close()
    if settings.ocr_enabled:
        import pytesseract
        return pytesseract.image_to_string(Image.open(path))
    return ""

# Conservative baseline parser: only values with explicit numeric result and nearby unit.
PARAM_RE = re.compile(r"(?P<name>[A-Za-z][A-Za-z0-9 /()_-]{1,45}?)\s{1,}(?P<value>-?\d+(?:\.\d+)?)\s*(?P<unit>g/dL|mg/dL|mmol/L|10\^?3/?uL|%|U/L|mIU/L)?(?:\s+(?P<range>\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?))?", re.I)

def parse_parameters(text: str) -> list[dict[str, Any]]:
    out = []
    for m in PARAM_RE.finditer(text):
        name = m.group("name").strip()
        if len(name) < 2 or name.lower() in {"page", "date", "result"}: continue
        value = float(m.group("value"))
        raw_range = m.group("range")
        low = high = None
        if raw_range:
            nums = re.findall(r"\d+(?:\.\d+)?", raw_range)
            if len(nums) == 2: low, high = map(float, nums)
        status = "unknown"
        if low is not None and high is not None:
            status = "normal" if low <= value <= high else "outside_range"
        out.append({"parameter": name, "value": value, "unit": m.group("unit"), "reference_range": {"low": low, "high": high}, "status": status, "confidence": 0.55, "source": "regex_baseline"})
    # avoid duplicate regex matches on the same name/value
    seen, unique = set(), []
    for item in out:
        key = (item["parameter"].lower(), item["value"], item["unit"])
        if key not in seen: seen.add(key); unique.append(item)
    return unique[:200]

def summarize(text: str, category: str, params: list[dict]) -> dict:
    return {
        "category": category,
        "parameter_count": len(params),
        "outside_range_count": sum(p["status"] == "outside_range" for p in params),
        "uncertain_count": sum(p["confidence"] < 0.8 for p in params),
        "parameters": params,
        "notice": "Automated extraction is preliminary. Verify every value against the original report."
    }
