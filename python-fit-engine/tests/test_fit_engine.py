from fastapi.testclient import TestClient

from app.main import app
from app.ml.prediction import predict_experimental_fit_feedback
from app.ml.training import generate_synthetic_dev_dataset, train_and_evaluate_models
from app.schemas.fit import AnalyzeChartRequest
from app.services.measurement_normalizer import analyze_and_normalize_chart, fuzzy_match_header

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_rapidfuzz_header_matching():
    assert fuzzy_match_header("Bust") == "chest"
    assert fuzzy_match_header("Chest circumference") == "chest"
    assert fuzzy_match_header("Seat") == "hip"
    assert fuzzy_match_header("Inside leg") == "inseam"


def test_chart_normalization_flat_and_duplicates():
    req = AnalyzeChartRequest(
        brand_name="ASKET",
        product_name="The T-Shirt",
        category_slug="t-shirts",
        raw_headers=["Size", "Pit to Pit", "Back Length"],
        raw_rows=[
            ["M", 52, 71],
            ["M", 52, 71],
            ["L", 55, 73],
        ],
        source_unit="cm",
    )
    report = analyze_and_normalize_chart(req)
    assert report.detected_measurement_type == "garment_flat"
    assert report.duplicate_sizes == ["M"]
    assert report.normalized_rows[0].chest == 104.0  # doubled from 52 cm flat
    assert "shoulder_width" in report.missing_category_dimensions


def test_cross_brand_comparison_and_pulp_optimization():
    payload = {
        "body_profile": {"chest_cm": 102, "shoulder_width_cm": 45, "unit": "cm"},
        "category_slug": "t-shirts",
        "fit_preference": "Regular",
        "brands": [
            {
                "brand_name": "ASKET",
                "brand_slug": "asket",
                "product_id": "asket-tee",
                "product_name": "The T-Shirt",
                "category_slug": "t-shirts",
                "measurement_type": "garment_actual",
                "source_unit": "cm",
                "stretch_level": "Low",
                "data_quality_status": "verified",
                "rows": [
                    {"size_label": "S", "chest": 98},
                    {"size_label": "M", "chest": 104},
                    {"size_label": "L", "chest": 110},
                ],
            },
            {
                "brand_name": "KOTN",
                "brand_slug": "kotn",
                "product_id": "kotn-tee",
                "product_name": "Essential Crew",
                "category_slug": "t-shirts",
                "measurement_type": "garment_actual",
                "source_unit": "cm",
                "stretch_level": "Low",
                "data_quality_status": "verified",
                "rows": [
                    {"size_label": "S", "chest": 102},
                    {"size_label": "M", "chest": 112},
                    {"size_label": "L", "chest": 117},
                ],
            },
        ],
    }
    res = client.post("/api/v1/fit/compare-brands", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert len(data["comparisons"]) == 2
    asket = data["comparisons"][0]
    kotn = data["comparisons"][1]
    assert asket["recommended_size"] == "L"
    assert kotn["recommended_size"] == "M"
    assert asket["alternative_size"] is not None


def test_ml_pipeline_synthetic_dev_and_experimental_label(tmp_path):
    df = generate_synthetic_dev_dataset(n_samples=180, seed=7)
    eval_res = train_and_evaluate_models(df, is_synthetic_dev=True, save_dir=str(tmp_path))
    assert eval_res["experimental"] is True
    assert eval_res["is_synthetic_dev"] is True
    assert "logistic_regression" in eval_res["metrics"]
    assert "random_forest" in eval_res["metrics"]
    assert "gradient_boosting" in eval_res["metrics"]

    # Fallback when no production model is configured
    pred = predict_experimental_fit_feedback(6.0, 1.0, 1.5, 1, 0.2)
    assert pred["experimental"] is True
