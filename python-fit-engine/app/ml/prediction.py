import os
import joblib
import pandas as pd

from app.core.config import settings


def predict_experimental_fit_feedback(
    chest_ease_cm: float,
    shoulder_ease_cm: float,
    stretch_numeric: float,
    fit_pref_numeric: int,
    fit_distance: float,
) -> dict:
    """
    Runs experimental ML prediction ONLY if a trained model artifact exists.
    Otherwise gracefully reports unavailable without fabricating accuracy.
    """
    model_path = os.path.join(settings.model_dir, "fit_feedback_experimental.joblib")
    if not os.path.exists(model_path):
        return {
            "status": "unavailable",
            "experimental": True,
            "reason": "No production-trained feedback model available; deterministic engine active.",
        }

    bundle = joblib.load(model_path)
    features = pd.DataFrame(
        [
            {
                "chest_ease_cm": chest_ease_cm,
                "shoulder_ease_cm": shoulder_ease_cm,
                "stretch_numeric": stretch_numeric,
                "fit_pref_numeric": fit_pref_numeric,
                "fit_distance": fit_distance,
            }
        ]
    )
    model = bundle["model"]
    pred_idx = int(model.predict(features)[0])
    labels = bundle.get("labels", ["too_tight", "slightly_tight", "perfect", "slightly_loose", "too_loose"])
    return {
        "status": "experimental_prediction",
        "experimental": True,
        "is_synthetic_dev": bundle.get("is_synthetic_dev", True),
        "model_name": bundle.get("model_name", "unknown"),
        "predicted_feedback": labels[pred_idx] if pred_idx < len(labels) else "perfect",
    }
