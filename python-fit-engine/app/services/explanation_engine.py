from app.schemas.fit import ConfidenceLevel, DimensionMismatch


def build_grounded_explanation(
    brand_name: str,
    recommended_size: str | None,
    alternative_size: str | None,
    confidence: ConfidenceLevel,
    mismatches: list[DimensionMismatch],
    missing_dimensions: list[str],
) -> str:
    if not recommended_size:
        missing_txt = ", ".join(missing_dimensions) if missing_dimensions else "required dimensions"
        return f"Unable to compute a reliable size for {brand_name} because {missing_txt} are missing."

    primary_dim = max(mismatches, key=lambda m: abs(m.ease_cm), default=None) if mismatches else None
    parts = [f"Recommended size is {recommended_size} for {brand_name}."]
    if primary_dim:
        parts.append(
            f"Your {primary_dim.dimension.replace('_', ' ')} ({primary_dim.user_cm} cm vs {primary_dim.garment_cm} cm garment, {primary_dim.ease_cm:+.1f} cm ease) is the primary sizing factor."
        )
    if alternative_size:
        parts.append(f"Size {alternative_size} is the closest alternative.")
    if missing_dimensions:
        parts.append(
            f"Confidence is {confidence} because the chart or profile does not include: {', '.join(missing_dimensions)}."
        )
    return " ".join(parts)
