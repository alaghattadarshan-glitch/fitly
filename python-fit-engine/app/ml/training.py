"""
Experimental Machine Learning Fit-Feedback Pipeline (Scikit-learn).

Trains Logistic Regression (baseline), Random Forest, and Gradient Boosting
classifiers to predict user fit feedback classes:
  0: too_tight, 1: slightly_tight, 2: perfect, 3: slightly_loose, 4: too_loose

IMPORTANT:
- Synthetic data is used ONLY for development pipeline verification.
- Models trained on synthetic data are strictly labeled `experimental=True`
  and NEVER override deterministic sizing recommendations.
"""

import os
from typing import Any
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FIT_LABELS = ["too_tight", "slightly_tight", "perfect", "slightly_loose", "too_loose"]
FEATURE_COLUMNS = [
    "chest_ease_cm",
    "shoulder_ease_cm",
    "stretch_numeric",
    "fit_pref_numeric",
    "fit_distance",
]


def generate_synthetic_dev_dataset(n_samples: int = 300, seed: int = 42) -> pd.DataFrame:
    """Generates synthetic labelled samples strictly for dev pipeline tests."""
    rng = np.random.default_rng(seed)
    chest_ease = rng.uniform(-6.0, 22.0, size=n_samples)
    shoulder_ease = rng.uniform(-3.0, 6.0, size=n_samples)
    stretch = rng.choice([0.0, 1.5, 3.0, 5.0], size=n_samples)
    fit_pref = rng.choice([0, 1, 2, 3], size=n_samples)
    fit_dist = np.abs(chest_ease - (4.0 + fit_pref * 4.0)) / 6.0

    effective_ease = chest_ease + 0.5 * stretch - fit_pref * 3.5
    labels = np.where(
        effective_ease < 0.0,
        0,
        np.where(
            effective_ease < 3.5,
            1,
            np.where(
                effective_ease <= 9.5,
                2,
                np.where(effective_ease <= 14.0, 3, 4),
            ),
        ),
    )

    return pd.DataFrame(
        {
            "chest_ease_cm": chest_ease,
            "shoulder_ease_cm": shoulder_ease,
            "stretch_numeric": stretch,
            "fit_pref_numeric": fit_pref,
            "fit_distance": fit_dist,
            "target": labels,
        }
    )


def train_and_evaluate_models(
    df: pd.DataFrame,
    is_synthetic_dev: bool = True,
    save_dir: str | None = None,
) -> dict[str, Any]:
    X = df[FEATURE_COLUMNS]
    y = df["target"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )

    candidates = {
        "logistic_regression": Pipeline(
            [("scaler", StandardScaler()), ("clf", LogisticRegression(max_iter=500, class_weight="balanced"))]
        ),
        "random_forest": RandomForestClassifier(n_estimators=80, random_state=42, class_weight="balanced"),
        "gradient_boosting": GradientBoostingClassifier(n_estimators=80, random_state=42),
    }

    cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)
    results: dict[str, Any] = {}
    best_name = ""
    best_f1 = -1.0
    best_model = None

    for name, model in candidates.items():
        cv_scores = cross_val_score(model, X_train, y_train, cv=cv, scoring="f1_macro")
        model.fit(X_train, y_train)
        preds = model.predict(X_test)
        acc = float(accuracy_score(y_test, preds))
        macro_f1 = float(f1_score(y_test, preds, average="macro"))
        results[name] = {
            "cv_macro_f1_mean": round(float(np.mean(cv_scores)), 4),
            "test_accuracy": round(acc, 4),
            "test_macro_f1": round(macro_f1, 4),
        }
        if macro_f1 > best_f1:
            best_f1 = macro_f1
            best_name = name
            best_model = model

    artifact_path = None
    if save_dir and best_model is not None:
        os.makedirs(save_dir, exist_ok=True)
        artifact_path = os.path.join(save_dir, "fit_feedback_experimental.joblib")
        joblib.dump(
            {
                "model": best_model,
                "model_name": best_name,
                "experimental": True,
                "is_synthetic_dev": is_synthetic_dev,
                "features": FEATURE_COLUMNS,
                "labels": FIT_LABELS,
            },
            artifact_path,
        )

    return {
        "experimental": True,
        "is_synthetic_dev": is_synthetic_dev,
        "best_model": best_name,
        "metrics": results,
        "artifact_path": artifact_path,
    }
