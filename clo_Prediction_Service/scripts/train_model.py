import os
import sys
import json
import datetime
from pathlib import Path

import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    roc_auc_score,
    average_precision_score,
    f1_score,
    precision_recall_curve,
)
from joblib import dump
import shap  # NEW: for explainable AI


class CLOModelTrainer:
    """
    Trainer for per-CLO EARLY achievement prediction.

    Expected CSV columns (at minimum):
      - student_id
      - course_id
      - clo_id
      - clo_achieved          (0/1 label)
      - one or more numeric feature columns, e.g.:
          * attendance_pct
          * num_mapped_assessments
          * avg_mapped_pct
          * min_mapped_pct
          * max_mapped_pct
          * weighted_mapped_pct
          * num_completed_assessments
          * coverage_ratio

    Optional extra columns (treated as IDs, not features, if present):
      - snapshot_step         (1 = after first mapped assessment, etc.)
      - final_clo_score       (for analysis only, NOT used as feature)
    """

    def __init__(self, data_path, artifacts_dir="artifacts"):
        self.data_path = Path(data_path).resolve()

        # base_dir = clo_Prediction_Service
        base_dir = Path(__file__).resolve().parent.parent
        artifacts_dir = Path(artifacts_dir)

        # If artifacts_dir is relative, make it relative to clo_Prediction_Service
        if not artifacts_dir.is_absolute():
            artifacts_dir = base_dir / artifacts_dir

        self.artifacts_root = artifacts_dir
        self.artifacts_root.mkdir(parents=True, exist_ok=True)

        # Create a new version folder like: model_YYYYMMDD_HHMMSS
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        self.version_id = f"model_{timestamp}"
        self.artifacts_dir = self.artifacts_root / self.version_id
        self.artifacts_dir.mkdir(parents=True, exist_ok=True)

        # File storing which version is currently active
        self.active_version_file = self.artifacts_root / "ACTIVE_VERSION.txt"

        # Data / model attributes
        self.df: pd.DataFrame | None = None
        self.X: pd.DataFrame | None = None
        self.y: pd.Series | None = None
        self.features: list[str] | None = None

        self.X_train = None
        self.X_val = None
        self.y_train = None
        self.y_val = None

        self.scaler: StandardScaler | None = None
        self.model: LogisticRegression | None = None
        self.metrics: dict | None = None

    # ------------------------------------------------------------------
    # DATA LOADING & PREPARATION
    # ------------------------------------------------------------------
    def load_and_prepare_data(self):
        print(f"[1] Loading data from: {self.data_path}")
        if not self.data_path.exists():
            raise FileNotFoundError(
                f"Data file not found at {self.data_path}. "
                "Make sure the CSV exists (e.g. synthetic or DB-generated)."
            )

        self.df = pd.read_csv(self.data_path)

        if self.df.empty:
            raise ValueError("Training data CSV is empty.")

        print(f"    Rows: {self.df.shape[0]}, Columns: {self.df.shape[1]}")

        required_cols = {"student_id", "course_id", "clo_id", "clo_achieved"}
        missing = required_cols - set(self.df.columns)
        if missing:
            raise ValueError(
                f"Missing required columns in CSV: {missing}. "
                f"Found columns: {list(self.df.columns)}"
            )

        label_col = "clo_achieved"

        # Treat these as ID / non-feature columns IF present
        id_like_cols = [
            "student_id",
            "course_id",
            "clo_id",
            "snapshot_step",
            "final_clo_score",
        ]
        id_cols = [c for c in id_like_cols if c in self.df.columns]

        # Validate label
        label_series = self.df[label_col]
        if label_series.isna().any():
            raise ValueError(
                "Label column 'clo_achieved' contains missing values. "
                "Please clean or fill before training."
            )

        label_values = set(label_series.dropna().unique().tolist())
        if not label_values.issubset({0, 1}):
            raise ValueError(
                f"Invalid values in 'clo_achieved'. Expected only 0/1, got: {label_values}"
            )

        # Features are all non-ID, non-label columns
        feature_cols = [
            c for c in self.df.columns if c not in id_cols + [label_col]
        ]
        if not feature_cols:
            raise ValueError(
                "No feature columns found. "
                "You must include at least one numeric feature besides IDs and 'clo_achieved'."
            )

        print(f"    ID-like columns (ignored as features): {id_cols}")
        print(f"    Feature columns: {feature_cols}")

        X = self.df[feature_cols].copy()
        # Coerce to numeric (anything non-numeric becomes NaN then filled)
        X = X.apply(pd.to_numeric, errors="coerce").fillna(0.0)

        y = self.df[label_col].astype(int)

        self.X = X
        self.y = y
        self.features = feature_cols

        print(f"    Prepared X shape: {self.X.shape}, y length: {len(self.y)}")

        # Optional: show class balance
        pos_rate = float(self.y.mean())
        print(f"    Positive rate (clo_achieved=1): {pos_rate:.4f}")

    # ------------------------------------------------------------------
    # TRAIN / VALIDATION SPLIT
    # ------------------------------------------------------------------
    def split_data(self, test_size=0.2, random_state=42):
        if self.X is None or self.y is None:
            raise RuntimeError("Call load_and_prepare_data() before split_data().")

        # Use stratify if we have both classes present
        unique_labels = np.unique(self.y)
        if len(unique_labels) > 1:
            stratify = self.y
        else:
            print(
                "WARNING: Only one class found in labels. "
                "Stratified split is not possible; proceeding without stratify."
            )
            stratify = None

        self.X_train, self.X_val, self.y_train, self.y_val = train_test_split(
            self.X,
            self.y,
            test_size=test_size,
            random_state=random_state,
            stratify=stratify,
        )

        print(
            f"[2] Split data: Train={self.X_train.shape[0]} rows, "
            f"Val={self.X_val.shape[0]} rows"
        )

    # ------------------------------------------------------------------
    # MODEL TRAINING
    # ------------------------------------------------------------------
    def train_model(self):
        if self.X_train is None or self.y_train is None:
            raise RuntimeError("Call split_data() before train_model().")

        print("[3] Training Logistic Regression model (early prediction mode)...")

        self.scaler = StandardScaler()
        X_train_scaled = self.scaler.fit_transform(self.X_train)

        self.model = LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            n_jobs=-1,
        )
        self.model.fit(X_train_scaled, self.y_train)

        print("    Training complete.")

    # ------------------------------------------------------------------
    # EVALUATION
    # ------------------------------------------------------------------
    def evaluate(self, threshold=0.5):
        if self.model is None or self.scaler is None:
            raise RuntimeError("Call train_model() before evaluate().")

        print(f"[4] Evaluating model (threshold={threshold})...")

        X_val_scaled = self.scaler.transform(self.X_val)
        proba = self.model.predict_proba(X_val_scaled)[:, 1]
        preds = (proba >= threshold).astype(int)

        metrics: dict[str, float | int] = {}

        # Some metrics require both classes present in y_val
        unique_labels = np.unique(self.y_val)
        if len(unique_labels) > 1:
            try:
                metrics["roc_auc"] = float(roc_auc_score(self.y_val, proba))
            except Exception as e:
                print(f"    Warning: ROC AUC could not be computed: {e}")

            try:
                metrics["average_precision"] = float(
                    average_precision_score(self.y_val, proba)
                )
            except Exception as e:
                print(f"    Warning: Average precision could not be computed: {e}")

            try:
                metrics["f1"] = float(f1_score(self.y_val, preds))
            except Exception as e:
                print(f"    Warning: F1 could not be computed: {e}")
        else:
            print(
                "    Only one class present in validation labels. "
                "Skipping ROC AUC / Average Precision / F1."
            )

        # Always compute basic stats
        metrics["positive_rate_val"] = float(self.y_val.mean())
        metrics["mean_predicted_proba"] = float(proba.mean())

        # Precision-Recall curve summary
        try:
            precision, recall, _ = precision_recall_curve(self.y_val, proba)
            metrics["pr_curve_points"] = len(precision)
        except Exception:
            metrics["pr_curve_points"] = 0

        self.metrics = metrics

        print("    Validation metrics:")
        for k, v in metrics.items():
            if isinstance(v, float):
                print(f"      {k}: {v:.4f}")
            else:
                print(f"      {k}: {v}")

    # ------------------------------------------------------------------
    # SAVE ARTIFACTS (MODEL + SCALER + METADATA + SHAP)
    # ------------------------------------------------------------------
    def save_artifacts(self):
        if self.model is None or self.scaler is None:
            raise RuntimeError("Call train_model() before save_artifacts().")

        print(f"[5] Saving artifacts to: {self.artifacts_dir}")

        # Save model & scaler
        model_path = self.artifacts_dir / "model.joblib"
        scaler_path = self.artifacts_dir / "scaler.joblib"
        dump(self.model, model_path)
        dump(self.scaler, scaler_path)

        # Save metadata (features, metrics, etc.)
        metadata = {
            "version_id": self.version_id,
            "data_path": str(self.data_path),
            "trained_at": datetime.datetime.now().isoformat(),
            "features": self.features,
            "metrics": self.metrics,
        }

        metadata_path = self.artifacts_dir / "metadata.json"
        with open(metadata_path, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)

        print(f"    Saved model -> {model_path.name}")
        print(f"    Saved scaler -> {scaler_path.name}")
        print(f"    Saved metadata -> {metadata_path.name}")

        # -----------------------------
        # NEW: SHAP explainer artifacts
        # -----------------------------
        print("    Preparing SHAP explainer...")

        if self.X_train is None:
            raise RuntimeError(
                "X_train is None. Ensure split_data() was called before save_artifacts()."
            )

        # sample up to 100 training rows as background
        background_df = self.X_train.sample(
            min(100, len(self.X_train)), random_state=42
        )
        background_scaled = self.scaler.transform(background_df)

        # For logistic regression, LinearExplainer is appropriate
        explainer = shap.LinearExplainer(self.model, background_scaled)

        background_path = self.artifacts_dir / "background.npy"
        np.save(background_path, background_scaled)

        explainer_path = self.artifacts_dir / "explainer.joblib"
        dump(explainer, explainer_path)

        print("    Saved SHAP explainer and background data.")

        # Update ACTIVE_VERSION.txt
        try:
            with open(self.active_version_file, "w", encoding="utf-8") as f:
                f.write(self.version_id)
            print(f"    Updated active version -> {self.version_id}")
        except Exception as e:
            print(f"    Warning: Could not update ACTIVE_VERSION.txt: {e}")

    # ------------------------------------------------------------------
    # FULL PIPELINE
    # ------------------------------------------------------------------
    def run_training_pipeline(self, threshold=0.5):
        print("==== CLO Early Prediction Model Training Pipeline ====")
        print(f"Data file: {self.data_path}")
        print(f"Artifacts root: {self.artifacts_root}")
        print(f"Version ID: {self.version_id}")

        self.load_and_prepare_data()
        self.split_data()
        self.train_model()
        self.evaluate(threshold=threshold)
        self.save_artifacts()

        print("==== Training completed successfully. ====")


def main():
    """
    Command-line entry point (EARLY PREDICTION MODE).

    Usage:
        python scripts/train_model.py path/to/data.csv

    If no argument is provided, it will try (in this order):
        ./data/ml_full_features_early_synth.csv
        ./data/ml_full_features_synth.csv
        ./data/ml_full_features_db.csv
        ./data/ml_full_features.csv
    under clo_Prediction_Service.
    """
    base_dir = Path(__file__).resolve().parent.parent  # clo_Prediction_Service
    data_candidates = []

    # 1) CLI argument
    if len(sys.argv) > 1:
        cli_path = Path(sys.argv[1])
        data_candidates.append(cli_path)

    # 2) Default locations under data/
    data_dir = base_dir / "data"
    data_candidates.extend(
        [
            data_dir / "ml_full_features_early_synth.csv",  # NEW: early synthetic
            data_dir / "ml_full_features_synth.csv",
            data_dir / "ml_full_features_db.csv",
            data_dir / "ml_full_features.csv",
        ]
    )

    data_path = None
    for candidate in data_candidates:
        if candidate is not None and Path(candidate).exists():
            data_path = Path(candidate)
            break

    if data_path is None:
        print("ERROR: Could not find any training CSV. Tried:")
        for c in data_candidates:
            print("   -", c)
        print(
            "\nUsage: python scripts/train_model.py path/to/data.csv\n"
            "Or place a CSV inside clo_Prediction_Service/data/ with one of these names:\n"
            "  - ml_full_features_early_synth.csv  (recommended for early mode)\n"
            "  - ml_full_features_synth.csv\n"
            "  - ml_full_features_db.csv\n"
            "  - ml_full_features.csv"
        )
        sys.exit(1)

    print(f"Using training data: {data_path}")

    trainer = CLOModelTrainer(str(data_path), artifacts_dir="artifacts")
    trainer.run_training_pipeline(threshold=0.5)


if __name__ == "__main__":
    main()
