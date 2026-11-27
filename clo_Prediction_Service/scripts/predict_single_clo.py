import json
from pathlib import Path

import joblib
import pandas as pd
import numpy as np
import shap  # NEW for explainability


# -------------------------------------------------------------------
# Weights (mirror of your Node.js weightCalculator)
# -------------------------------------------------------------------

THEORY_ASSESSMENT_WEIGHTS = {
    "Quiz1": 0.0375,
    "Quiz2": 0.0375,
    "Quiz3": 0.0375,
    "Quiz4": 0.0375,
    "Assignment1": 0.025,
    "Assignment2": 0.025,
    "Assignment3": 0.025,
    "Assignment4": 0.025,
    "Midterm": 0.25,
    "Final": 0.50,
}

LAB_ASSESSMENT_WEIGHTS = {
    "LabAssignment1": 0.0625,
    "LabAssignment2": 0.0625,
    "LabAssignment3": 0.0625,
    "LabAssignment4": 0.0625,
    "LabMidterm": 0.25,
    "LabFinal": 0.50,
}


def get_assessment_weight(part: str, name: str) -> float:
    """Match CU-Online weightCalculator logic."""
    if part == "Theory":
        return THEORY_ASSESSMENT_WEIGHTS.get(name, 0.0)
    if part == "Lab":
        return LAB_ASSESSMENT_WEIGHTS.get(name, 0.0)
    return 0.0


# -------------------------------------------------------------------
# LOAD MODEL + EXPLAINER
# -------------------------------------------------------------------

def load_latest_model(artifacts_root: str | None = None):
    """
    Load model, scaler, metadata, SHAP explainer from:
    clo_Prediction_Service/artifacts/
    """
    # scripts/ is inside clo_Prediction_Service/
    base_dir = Path(__file__).resolve().parent.parent  # FIXED PATH

    if artifacts_root is None:
        artifacts_root = base_dir / "artifacts"
    else:
        artifacts_root = Path(artifacts_root)

    active_file = artifacts_root / "ACTIVE_VERSION.txt"

    if not active_file.exists():
        raise FileNotFoundError(
            f"{active_file} not found.\n"
            f"Train a model first so ACTIVE_VERSION.txt is created."
        )

    version_id = active_file.read_text(encoding="utf-8").strip()
    if not version_id:
        raise RuntimeError("ACTIVE_VERSION.txt is empty.")

    version_dir = artifacts_root / version_id
    if not version_dir.exists():
        raise FileNotFoundError(f"Version folder not found: {version_dir}")

    print(f"\nLoading model version: {version_id}")
    print(f"From: {version_dir}")

    model_path = version_dir / "model.joblib"
    scaler_path = version_dir / "scaler.joblib"
    metadata_path = version_dir / "metadata.json"
    explainer_path = version_dir / "explainer.joblib"
    background_path = version_dir / "background.npy"

    if not model_path.exists() or not scaler_path.exists() or not metadata_path.exists():
        raise FileNotFoundError(
            "model.joblib, scaler.joblib or metadata.json missing.\n"
            f"Folder checked: {version_dir}"
        )

    model = joblib.load(model_path)
    scaler = joblib.load(scaler_path)

    with metadata_path.open("r", encoding="utf-8") as f:
        metadata = json.load(f)

    features = metadata.get("features", [])
    if not features:
        raise RuntimeError("No 'features' found in metadata.json")

    # SHAP explainer
    if explainer_path.exists():
        explainer = joblib.load(explainer_path)
        print("Loaded SHAP explainer ✔")
    else:
        explainer = None
        print("WARNING: No SHAP explainer found (explainer.joblib missing).")

    # Background dataset
    if background_path.exists():
        background = np.load(background_path)
    else:
        background = None

    return model, scaler, features, metadata, explainer, background


# -------------------------------------------------------------------
# EARLY-PREDICTION FEATURE BUILDER
# -------------------------------------------------------------------

def build_early_clo_features(
    attendance_pct: float,
    part: str,
    mapped_assessment_names: list[str],
    completed_assessments: list[dict],
) -> dict:
    """
    Build features for early CLO prediction.
    """
    # --- Total weight of all mapped assessments ---
    total_weight = sum(get_assessment_weight(part, n) for n in mapped_assessment_names)
    if total_weight <= 0:
        total_weight = 1.0

    # --- Completed assessments only ---
    pcts = []
    weighted_sum = 0.0

    for a in completed_assessments:
        name = a["name"]
        score = float(a["score"])
        total = float(a["total"])
        if total <= 0:
            continue
        pct = (score / total) * 100.0
        w = get_assessment_weight(part, name)
        pcts.append(pct)
        weighted_sum += pct * w

    if pcts:
        avg_pct = sum(pcts) / len(pcts)
        min_pct = min(pcts)
        max_pct = max(pcts)
    else:
        avg_pct = min_pct = max_pct = 0.0

    # Weighted average over completed assessments only
    completed_weight_sum = sum(get_assessment_weight(part, a["name"]) for a in completed_assessments)
    if completed_weight_sum > 0:
        weighted_pct = weighted_sum / completed_weight_sum
    else:
        weighted_pct = 0.0

    coverage_ratio = completed_weight_sum / total_weight
    coverage_ratio = max(0.0, min(coverage_ratio, 1.0))

    return {
        "attendance_pct": float(attendance_pct),
        "num_mapped_assessments": float(len(mapped_assessment_names)),
        "avg_mapped_pct": float(avg_pct),
        "min_mapped_pct": float(min_pct),
        "max_mapped_pct": float(max_pct),
        "weighted_mapped_pct": float(weighted_pct),
        "num_completed_assessments": float(len(pcts)),
        "coverage_ratio": float(coverage_ratio),
    }


def build_feature_row_from_marks(features: list[str]) -> pd.DataFrame:
    """
    Build one test row for the case:
      - CLO-1 mapped to [Quiz1, Final]
      - Only Quiz1 completed (8/10)
      - Final missing
      - attendance = 0
    """
    attendance_pct = 0.0
    part = "Theory"
    mapped_names = ["Quiz1", "Final"]
    completed = [{"name": "Quiz1", "score": 8, "total": 10}]

    feat_dict = build_early_clo_features(
        attendance_pct, part, mapped_names, completed
    )

    row = {f: float(feat_dict.get(f, 0.0)) for f in features}
    return pd.DataFrame([row])


# -------------------------------------------------------------------
# SHAP helper for reasoning text
# -------------------------------------------------------------------

def reasoning_text(features: list[str], shap_values: list[float], top_k: int = 5) -> str:
    if not shap_values:
        return "No explanation available."

    top_idx = sorted(
        range(len(shap_values)),
        key=lambda i: abs(shap_values[i]),
        reverse=True
    )[:top_k]

    parts = []
    for i in top_idx:
        feat = features[i]
        sv = shap_values[i]
        direction = "increased" if sv > 0 else "decreased"
        parts.append(f"{feat.replace('_', ' ')} {direction} the predicted likelihood (SHAP={sv:.3f}).")

    return " ".join(parts)


# -------------------------------------------------------------------
# MAIN FUNCTION: PREDICT AND SHAP
# -------------------------------------------------------------------

def predict_single_clo():
    model, scaler, features, metadata, explainer, background = load_latest_model()

    print("\nModel feature columns (ordered):")
    print(features)

    # Build early-prediction row
    X = build_feature_row_from_marks(features)
    print("\nFeature row:")
    print(X)

    # Scale
    X_scaled = scaler.transform(X)

    # Predict
    proba = model.predict_proba(X_scaled)[0, 1]
    print(f"\nPredicted probability: {proba:.4f}")

    if proba >= 0.7:
        print("Risk interpretation: HIGH chance (low risk)")
    elif proba >= 0.5:
        print("Risk interpretation: MEDIUM chance (monitor)")
    elif proba >= 0.3:
        print("Risk interpretation: LOW chance (high risk)")
    else:
        print("Risk interpretation: VERY LOW chance (critical risk)")

    # SHAP
    if explainer is None:
        print("\n[SHAP] Explainer missing. Retrain model to generate SHAP.")
        return

    print("\nComputing SHAP values...")

    shap_values = explainer.shap_values(X_scaled)

    # Handle multi-class lists
    if isinstance(shap_values, list):
        shap_values = shap_values[1] if len(shap_values) > 1 else shap_values[0]

    shap_vec = shap_values[0]
    shap_list = [float(v) for v in shap_vec]

    print("\nPer-feature SHAP contributions:")
    for feat, sv in zip(features, shap_list):
        direction = "increases" if sv > 0 else "decreases"
        print(f"  {feat}: {sv:.4f} ({direction} predicted achievement)")

    # Summary reasoning
    print("\nReasoning Summary:")
    print(reasoning_text(features, shap_list))


if __name__ == "__main__":
    predict_single_clo()
