from app.services import classify, parse_parameters

def test_classify_lab():
    assert classify("Hemoglobin 13.2 g/dL Reference Range 12.0 - 15.5") == "laboratory"

def test_classify_radiology():
    assert classify("Findings: no acute opacity. Impression: normal.") == "radiology"

def test_parse_reference_range():
    rows = parse_parameters("Hemoglobin 13.2 g/dL 12.0 - 15.5")
    assert rows and rows[0]["status"] == "normal"
