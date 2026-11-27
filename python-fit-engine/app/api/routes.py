from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel

from app.core.config import settings
from app.schemas.fit import (
    AnalyzeChartRequest,
    BrandChartInput,
    BrandComparisonRequest,
    BrandComparisonResponse,
    BodyProfileInput,
    DataQualityReport,
    FeedbackSubmissionRequest,
    FitPreference,
    SizeOptimizationResult,
)
from app.services.cross_brand_analyzer import compare_brands, optimize_single_brand
from app.services.measurement_normalizer import analyze_and_normalize_chart, normalize_body_profile

router = APIRouter(prefix="/api/v1", tags=["fit-intelligence"])

# In-memory consented feedback buffer (production writes to PostgreSQL via Next.js)
_CONSENTED_FEEDBACK_LOG: list[dict] = []


def verify_internal_key(x_fitly_internal_key: str | None = Header(default=None)):
    if settings.internal_api_key and x_fitly_internal_key != settings.internal_api_key:
        raise HTTPException(status_code=401, detail="Invalid internal service key")


class OptimizeRequest(BaseModel):
    body_profile: BodyProfileInput
    brand: BrandChartInput
    fit_preference: FitPreference = "Regular"


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.version,
        "environment": settings.environment,
    }


@router.post("/fit/analyze", response_model=DataQualityReport, dependencies=[Depends(verify_internal_key)])
def analyze_chart_endpoint(req: AnalyzeChartRequest):
    return analyze_and_normalize_chart(req)


@router.post("/fit/optimize", response_model=SizeOptimizationResult, dependencies=[Depends(verify_internal_key)])
def optimize_size_endpoint(req: OptimizeRequest):
    body_cm = normalize_body_profile(req.body_profile)
    return optimize_single_brand(body_cm, req.brand, req.fit_preference)


@router.post("/fit/compare-brands", response_model=BrandComparisonResponse, dependencies=[Depends(verify_internal_key)])
def compare_brands_endpoint(req: BrandComparisonRequest):
    return compare_brands(req)


@router.post("/fit/feedback", dependencies=[Depends(verify_internal_key)])
def submit_feedback_endpoint(req: FeedbackSubmissionRequest):
    if req.consented_for_training:
        _CONSENTED_FEEDBACK_LOG.append(req.model_dump())
    return {
        "recorded": True,
        "consented_for_training": req.consented_for_training,
        "queued_samples": len(_CONSENTED_FEEDBACK_LOG),
    }
