"""
Advanced Fit Scoring Engine using NumPy & SciPy.

Computes weighted normalized fit distance:
    D = sum(w_i * normalized_difference_i^2)
and maps D to an interpretable compatibility score (0-100).
Does NOT claim uncalibrated probability.
"""

import math
import numpy as np

from app.schemas.fit import (
    BrandChartInput,
    DimensionMismatch,
    FitPreference,
    SizeChartRowInput,
    StretchLevel,
)
from app.services.measurement_normalizer import to_cm

STRETCH_REDUCTION_CM: dict[StretchLevel, float] = {
    "None": 0.0,
    "Low": 1.5,
    "Medium": 3.0,
    "High": 5.0,
}

# Category-specific dimension weights
CATEGORY_WEIGHTS: dict[str, dict[str, float]] = {
    "tops": {"chest": 0.50, "shoulder_width": 0.30, "waist": 0.10, "sleeve_length": 0.10},
    "bottoms": {"waist": 0.45, "hip": 0.35, "inseam": 0.20},
}

# Target garment ease ranges (cm) per fit preference
EASE_RANGES: dict[FitPreference, dict[str, tuple[float, float]]] = {
    "Slim": {"chest": (2.0, 6.0), "waist": (1.0, 4.0), "hip": (2.0, 5.0), "shoulder_width": (-0.5, 1.5), "sleeve_length": (-1.5, 1.5), "inseam": (-2.0, 2.0)},
    "Regular": {"chest": (5.0, 11.0), "waist": (3.0, 7.0), "hip": (4.0, 9.0), "shoulder_width": (0.0, 2.5), "sleeve_length": (-1.0, 2.5), "inseam": (-1.5, 2.5)},
    "Relaxed": {"chest": (10.0, 17.0), "waist": (6.0, 11.0), "hip": (7.0, 13.0), "shoulder_width": (1.0, 4.0), "sleeve_length": (-0.5, 3.5), "inseam": (-1.5, 3.0)},
    "Oversized": {"chest": (16.0, 26.0), "waist": (10.0, 18.0), "hip": (11.0, 20.0), "shoulder_width": (2.5, 7.0), "sleeve_length": (0.0, 5.0), "inseam": (-1.0, 3.5)},
}

BODY_KEY_MAP = {
    "chest": "chest_cm",
    "waist": "waist_cm",
    "hip": "hips_cm",
    "shoulder_width": "shoulder_width_cm",
    "sleeve_length": "sleeve_length_cm",
    "inseam": "inseam_cm",
}


def _category_group(category_slug: str) -> str:
    c = category_slug.lower()
    if any(w in c for w in ("jean", "trouser", "pant", "short")):
        return "bottoms"
    return "tops"


def score_size_row(
    body_cm: dict[str, float | None],
    brand: BrandChartInput,
    row: SizeChartRowInput,
    fit_preference: FitPreference,
) -> tuple[float | None, float | None, list[DimensionMismatch], list[str]]:
    """Returns (compatibility_score, fit_distance, mismatches, missing_dimensions)."""
    group = _category_group(brand.category_slug)
    weights = CATEGORY_WEIGHTS[group]
    stretch_give = STRETCH_REDUCTION_CM.get(brand.stretch_level, 0.0)
    ease_table = EASE_RANGES[fit_preference]

    mismatches: list[DimensionMismatch] = []
    missing_dimensions: list[str] = []
    weighted_sq_diffs: list[float] = []
    active_weights: list[float] = []

    for dim_key, weight in weights.items():
        user_val = body_cm.get(BODY_KEY_MAP[dim_key])
        raw_garment = getattr(row, dim_key, None)
        garment_val = to_cm(raw_garment, brand.source_unit)

        if brand.measurement_type == "garment_flat" and dim_key in ("chest", "waist", "hip") and garment_val is not None:
            garment_val = round(garment_val * 2.0, 2)

        if user_val is None or garment_val is None:
            missing_dimensions.append(dim_key)
            continue

        if brand.measurement_type == "body_chart":
            # Body chart: ideal difference is 0 cm; tolerance +-3 cm
            ease = round(garment_val - user_val, 2)
            target_min, target_max = -2.5, 2.5
        else:
            ease = round(garment_val - user_val, 2)
            base_min, base_max = ease_table[dim_key]
            target_min = round(base_min - stretch_give, 2)
            target_max = round(base_max, 2)

        target_mid = (target_min + target_max) / 2.0
        half_span = max((target_max - target_min) / 2.0, 1.5)

        if target_min <= ease <= target_max:
            norm_diff = abs(ease - target_mid) / (half_span * 2.0)
            status = "optimal"
        elif ease < target_min:
            deficit = target_min - ease
            norm_diff = 0.5 + (deficit / half_span)
            status = "too_tight" if deficit > 4.0 else "slightly_tight"
        else:
            excess = ease - target_max
            norm_diff = 0.5 + (excess / half_span)
            status = "too_loose" if excess > 5.0 else "slightly_loose"

        weighted_sq_diffs.append(weight * (norm_diff ** 2))
        active_weights.append(weight)
        mismatches.append(
            DimensionMismatch(
                dimension=dim_key,
                user_cm=user_val,
                garment_cm=garment_val,
                ease_cm=ease,
                target_min_cm=target_min,
                target_max_cm=target_max,
                normalized_diff=round(norm_diff, 3),
                status=status,
            )
        )

    if not active_weights:
        return None, None, mismatches, missing_dimensions

    total_w = float(np.sum(active_weights))
    fit_distance = float(np.sum(weighted_sq_diffs) / total_w)

    # Smooth exponential decay from distance D -> 0..100 compatibility score
    score = round(100.0 * math.exp(-0.85 * fit_distance), 1)
    return score, round(fit_distance, 4), mismatches, missing_dimensions
