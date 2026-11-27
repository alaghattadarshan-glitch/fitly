from app.schemas.fit import ConfidenceLevel


def assess_confidence(
    recommended_size: str | None,
    missing_dimensions: list[str],
    data_quality_status: str,
) -> ConfidenceLevel:
    if not recommended_size:
        return "no_recommendation"
    unverified = data_quality_status in ("user_supplied", "ai_extracted_pending_review", "incomplete", "outdated")
    if unverified or len(missing_dimensions) >= 2:
        return "low"
    if len(missing_dimensions) == 1:
        return "moderate"
    return "high"
