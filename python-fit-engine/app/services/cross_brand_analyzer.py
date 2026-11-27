from app.schemas.fit import (
    BrandComparisonItem,
    BrandComparisonRequest,
    BrandComparisonResponse,
    SizeOptimizationResult,
)
from app.services.confidence_engine import assess_confidence
from app.services.explanation_engine import build_grounded_explanation
from app.services.fit_optimizer import optimize_size_selection
from app.services.measurement_normalizer import normalize_body_profile


def optimize_single_brand(
    body_cm: dict[str, float | None],
    brand,
    fit_preference,
) -> SizeOptimizationResult:
    rec_size, alt_size, fit_score, fit_dist, mismatches, missing = optimize_size_selection(
        body_cm, brand, fit_preference
    )
    confidence = assess_confidence(rec_size, missing, brand.data_quality_status)
    explanation = build_grounded_explanation(
        brand_name=brand.brand_name,
        recommended_size=rec_size,
        alternative_size=alt_size,
        confidence=confidence,
        mismatches=mismatches,
        missing_dimensions=missing,
    )
    return SizeOptimizationResult(
        recommended_size=rec_size,
        alternative_size=alt_size,
        fit_score=fit_score,
        fit_distance=fit_dist,
        confidence=confidence,
        data_quality=brand.data_quality_status,
        missing_dimensions=missing,
        mismatches=mismatches,
        explanation=explanation,
    )


def compare_brands(req: BrandComparisonRequest) -> BrandComparisonResponse:
    body_cm = normalize_body_profile(req.body_profile)
    items: list[BrandComparisonItem] = []

    for brand in req.brands:
        res = optimize_single_brand(body_cm, brand, req.fit_preference)
        items.append(
            BrandComparisonItem(
                brand_name=brand.brand_name,
                brand_slug=brand.brand_slug,
                product_id=brand.product_id,
                product_name=brand.product_name,
                category_slug=brand.category_slug,
                recommended_size=res.recommended_size,
                alternative_size=res.alternative_size,
                fit_score=res.fit_score,
                mismatches=res.mismatches,
                confidence=res.confidence,
                data_quality=res.data_quality,
                explanation=res.explanation,
            )
        )

    return BrandComparisonResponse(
        category_slug=req.category_slug,
        fit_preference=req.fit_preference,
        comparisons=items,
    )
