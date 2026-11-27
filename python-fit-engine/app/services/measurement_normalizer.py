"""
Intelligent Measurement Processing using NumPy, Pandas, and RapidFuzz.

Handles unit normalization, fuzzy header matching without conflating distinct
measurement definitions, duplicate detection, and suspicious-value checks.
"""

import numpy as np
import pandas as pd
from rapidfuzz import fuzz, process

from app.schemas.fit import (
    AnalyzeChartRequest,
    BodyProfileInput,
    DataQualityReport,
    MeasurementType,
    SizeChartRowInput,
)

INCH_TO_CM = 2.54

CANONICAL_HEADER_SYNONYMS: dict[str, list[str]] = {
    "size_label": ["size", "size label", "tag size", "uk", "eu", "us"],
    "chest": ["chest", "bust", "chest circumference", "across chest", "pit to pit", "half chest"],
    "waist": ["waist", "waist circumference", "natural waist", "waistband"],
    "hip": ["hip", "hips", "seat", "hip circumference"],
    "shoulder_width": ["shoulder", "shoulder width", "across shoulder"],
    "garment_length": ["length", "garment length", "back length", "body length", "total length"],
    "sleeve_length": ["sleeve", "sleeve length", "arm length"],
    "inseam": ["inseam", "inside leg", "inner leg"],
}

FLAT_KEYWORDS = ("pit to pit", "pit-to-pit", "half chest", "across chest", "flat")


def to_cm(value: float | None, unit: str) -> float | None:
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return None
    if unit == "in":
        return round(float(value) * INCH_TO_CM, 2)
    return round(float(value), 2)


def normalize_body_profile(profile: BodyProfileInput) -> dict[str, float | None]:
    u = profile.unit
    return {
        "chest_cm": to_cm(profile.chest_cm, u),
        "waist_cm": to_cm(profile.waist_cm, u),
        "hips_cm": to_cm(profile.hips_cm, u),
        "shoulder_width_cm": to_cm(profile.shoulder_width_cm, u),
        "sleeve_length_cm": to_cm(profile.sleeve_length_cm, u),
        "inseam_cm": to_cm(profile.inseam_cm, u),
        "torso_length_cm": to_cm(profile.torso_length_cm, u),
        "height_cm": to_cm(profile.height_cm, u),
    }


def fuzzy_match_header(raw_header: str) -> str | None:
    cleaned = raw_header.strip().lower()
    if not cleaned:
        return None
    best_key: str | None = None
    best_score = 0.0
    for canonical, candidates in CANONICAL_HEADER_SYNONYMS.items():
        match = process.extractOne(cleaned, candidates, scorer=fuzz.WRatio)
        if match and match[1] > best_score:
            best_score = float(match[1])
            best_key = canonical
    return best_key if best_score >= 75.0 else None


def analyze_and_normalize_chart(req: AnalyzeChartRequest) -> DataQualityReport:
    mapped_headers: dict[str, str | None] = {h: fuzzy_match_header(h) for h in req.raw_headers}

    # Detect measurement type conservatively
    header_joined = " ".join(req.raw_headers).lower()
    detected_type: MeasurementType = req.measurement_type_hint or (
        "garment_flat" if any(k in header_joined for k in FLAT_KEYWORDS) else "garment_actual"
    )

    df = pd.DataFrame(req.raw_rows, columns=req.raw_headers)
    size_col = next((h for h, k in mapped_headers.items() if k == "size_label"), req.raw_headers[0] if req.raw_headers else None)

    duplicate_sizes: list[str] = []
    if size_col and size_col in df.columns:
        counts = df[size_col].astype(str).str.strip().value_counts()
        duplicate_sizes = [str(idx) for idx, cnt in counts.items() if cnt > 1 and idx != ""]

    suspicious_values: list[str] = []
    normalized_rows: list[SizeChartRowInput] = []

    for _, raw_row in df.iterrows():
        size_label = str(raw_row[size_col]).strip() if size_col else ""
        if not size_label:
            continue

        row_dict: dict[str, float | str | None] = {"size_label": size_label}
        for raw_h, canonical_k in mapped_headers.items():
            if not canonical_k or canonical_k == "size_label":
                continue
            raw_val = raw_row.get(raw_h)
            if raw_val is None or str(raw_val).strip() == "":
                continue
            try:
                num = float(str(raw_val).replace("cm", "").replace("in", "").strip())
            except ValueError:
                suspicious_values.append(f"{size_label} {canonical_k}: non-numeric value '{raw_val}'")
                continue

            if num <= 0 or num > 300:
                suspicious_values.append(f"{size_label} {canonical_k}: out-of-bounds value {num}")
                continue

            cm_val = to_cm(num, req.source_unit)
            if canonical_k == "chest" and cm_val is not None:
                if detected_type == "garment_flat":
                    cm_val = round(cm_val * 2.0, 2)
                elif cm_val < 70.0:
                    suspicious_values.append(
                        f"{size_label} chest ({cm_val} cm) appears to be a flat half-chest width rather than circumference"
                    )
            row_dict[canonical_k] = cm_val

        normalized_rows.append(SizeChartRowInput(**row_dict))  # type: ignore[arg-type]

    # Check missing category dimensions
    cat = req.category_slug.lower()
    expected = ["waist", "hip", "inseam"] if any(w in cat for w in ("jean", "trouser", "pant", "short")) else ["chest", "shoulder_width", "garment_length"]
    missing_dims = [
        dim for dim in expected if all(getattr(r, dim) is None for r in normalized_rows)
    ]

    return DataQualityReport(
        mapped_headers=mapped_headers,
        detected_measurement_type=detected_type,
        source_unit=req.source_unit,
        duplicate_sizes=duplicate_sizes,
        suspicious_values=suspicious_values,
        missing_category_dimensions=missing_dims,
        normalized_rows=normalized_rows,
    )
