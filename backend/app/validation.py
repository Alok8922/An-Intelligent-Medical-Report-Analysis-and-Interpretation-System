def compare_to_report_range(value: float, low: float | None, high: float | None) -> str:
    if low is None or high is None:
        return "unknown"
    if low > high:
        return "invalid_reference_range"
    return "normal" if low <= value <= high else "outside_range"
