from typing import Literal
from pydantic import BaseModel, Field

FitPreference = Literal["Slim", "Regular", "Relaxed", "Oversized"]
StretchLevel = Literal["None", "Low", "Medium", "High"]
MeasurementType = Literal["body_chart", "garment_actual", "garment_flat"]
ConfidenceLevel = Literal["high", "moderate", "low", "no_recommendation"]


class BodyProfileInput(BaseModel):
    chest_cm: float | None = Field(default=None, ge=40, le=220)
    waist_cm: float | None = Field(default=None, ge=40, le=220)
    hips_cm: float | None = Field(default=None, ge=40, le=240)
    shoulder_width_cm: float | None = Field(default=None, ge=20, le=90)
    sleeve_length_cm: float | None = Field(default=None, ge=25, le=120)
    inseam_cm: float | None = Field(default=None, ge=25, le=130)
    torso_length_cm: float | None = Field(default=None, ge=30, le=95)
    height_cm: float | None = Field(default=None, ge=50, le=260)
    unit: Literal["cm", "in"] = "cm"


class SizeChartRowInput(BaseModel):
    size_label: str
    chest: float | None = None
    waist: float | None = None
    hip: float | None = None
    shoulder_width: float | None = None
    garment_length: float | None = None
    sleeve_length: float | None = None
    inseam: float | None = None


class BrandChartInput(BaseModel):
    brand_name: str
    brand_slug: str
    product_id: str
    product_name: str
    category_slug: str
    regional_system: str = "US/EU"
    measurement_type: MeasurementType = "garment_actual"
    source_unit: Literal["cm", "in"] = "cm"
    stretch_level: StretchLevel = "Low"
    data_quality_status: str = "verified"
    rows: list[SizeChartRowInput]


class DimensionMismatch(BaseModel):
    dimension: str
    user_cm: float
    garment_cm: float
    ease_cm: float
    target_min_cm: float
    target_max_cm: float
    normalized_diff: float
    status: Literal["optimal", "slightly_tight", "slightly_loose", "too_tight", "too_loose"]


class SizeOptimizationResult(BaseModel):
    recommended_size: str | None
    alternative_size: str | None
    fit_score: float | None
    fit_distance: float | None
    confidence: ConfidenceLevel
    data_quality: str
    missing_dimensions: list[str]
    mismatches: list[DimensionMismatch]
    explanation: str
    experimental_ml_prediction: dict | None = None


class BrandComparisonRequest(BaseModel):
    body_profile: BodyProfileInput
    category_slug: str = "t-shirts"
    fit_preference: FitPreference = "Regular"
    brands: list[BrandChartInput]


class BrandComparisonItem(BaseModel):
    brand_name: str
    brand_slug: str
    product_id: str
    product_name: str
    category_slug: str
    recommended_size: str | None
    alternative_size: str | None
    fit_score: float | None
    mismatches: list[DimensionMismatch]
    confidence: ConfidenceLevel
    data_quality: str
    explanation: str


class BrandComparisonResponse(BaseModel):
    engine: str = "python-fit-engine"
    category_slug: str
    fit_preference: FitPreference
    comparisons: list[BrandComparisonItem]


class AnalyzeChartRequest(BaseModel):
    brand_name: str
    product_name: str
    category_slug: str
    raw_headers: list[str]
    raw_rows: list[list[str | float | int | None]]
    source_unit: Literal["cm", "in"] = "cm"
    measurement_type_hint: MeasurementType | None = None


class DataQualityReport(BaseModel):
    mapped_headers: dict[str, str | None]
    detected_measurement_type: MeasurementType
    source_unit: Literal["cm", "in"]
    duplicate_sizes: list[str]
    suspicious_values: list[str]
    missing_category_dimensions: list[str]
    normalized_rows: list[SizeChartRowInput]


class FeedbackSubmissionRequest(BaseModel):
    brand_name: str
    product_category: str
    purchased_size: str
    recommended_size: str | None = None
    actual_fit: Literal["too_tight", "slightly_tight", "perfect", "slightly_loose", "too_loose"]
    was_recommendation_correct: bool | None = None
    consented_for_training: bool = False
    notes: str | None = None
