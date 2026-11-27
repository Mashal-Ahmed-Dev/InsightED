import json
import logging
from pathlib import Path
from typing import Dict, List, Any

import joblib
import numpy as np
import pandas as pd
import shap  # needed so joblib can load the explainer

from app.model.schemas import (
    PredictionResponse,
    ModelInfo,
    ExplanationPayload,
    FeatureContribution,
)

logger = logging.getLogger(__name__)


class PredictionService:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.features: List[str] | None = None
        self.model_info: Dict[str, Any] | None = None
        self.model_loaded: bool = False

        # NEW: SHAP-related
        self.explainer = None
        self.background: np.ndarray | None = None

        # Root folder containing versioned models
        self.artifacts_root = Path("artifacts")
        self.active_version_file = self.artifacts_root / "ACTIVE_VERSION.txt"

        # Specific version folder currently in use, e.g. artifacts/model_20251127_013045
        self.artifacts_path: Path | None = None

    # ---------------------------------------------------
    # Version discovery / selection helpers
    # ---------------------------------------------------
    def _discover_versions(self) -> List[Path]:
        """
        Return a sorted list of all version directories under artifacts/.
        """
        if not self.artifacts_root.exists():
            return []
        return sorted(
            [p for p in self.artifacts_root.iterdir() if p.is_dir()],
            key=lambda p: p.name,
        )

    def _load_active_version_name(self) -> str | None:
        """
        Read ACTIVE_VERSION.txt if present.
        """
        if self.active_version_file.exists():
            text = self.active_version_file.read_text(encoding="utf-8").strip()
            return text or None
        return None

    def _select_artifacts_path(self) -> Path:
        """
        Decide which version directory to use:
        - Prefer ACTIVE_VERSION.txt if it points to an existing folder.
        - Otherwise, fall back to the latest version folder.
        """
        active_name = self._load_active_version_name()
        if active_name:
            candidate = self.artifacts_root / active_name
            if candidate.is_dir():
                return candidate

        versions = self._discover_versions()
        if not versions:
            raise RuntimeError("No model versions found in 'artifacts/'")

        # Fallback: latest folder by name
        selected = versions[-1]

        # Persist as active for next time
        self.active_version_file.write_text(selected.name, encoding="utf-8")
        return selected

    # ---------------------------------------------------
    # Model loading (model.joblib / scaler.joblib / metadata.json / SHAP)
    # ---------------------------------------------------
    async def load_model(self):
        """
        Load model, scaler, features, version info, and SHAP explainer from the selected version directory.

        Expects each version folder to contain:
          - model.joblib
          - scaler.joblib
          - metadata.json
        And (if trained with SHAP support):
          - explainer.joblib
          - background.npy
        """
        try:
            # Decide which version folder to load if not already set
            if self.artifacts_path is None or not self.artifacts_path.is_dir():
                self.artifacts_path = self._select_artifacts_path()

            logger.info(f"Loading model from: {self.artifacts_path}")

            model_path = self.artifacts_path / "model.joblib"
            scaler_path = self.artifacts_path / "scaler.joblib"
            metadata_path = self.artifacts_path / "metadata.json"
            explainer_path = self.artifacts_path / "explainer.joblib"
            background_path = self.artifacts_path / "background.npy"

            if not model_path.exists() or not scaler_path.exists() or not metadata_path.exists():
                raise FileNotFoundError(
                    f"Expected files not found in {self.artifacts_path}: "
                    "model.joblib, scaler.joblib, metadata.json"
                )

            self.model = joblib.load(model_path)
            self.scaler = joblib.load(scaler_path)

            with metadata_path.open("r", encoding="utf-8") as f:
                metadata = json.load(f)

            features = metadata.get("features", [])
            if not features:
                raise RuntimeError("No 'features' found in metadata.json")

            metrics = metadata.get("metrics", {}) or {}

            # Build internal model_info structure compatible with ModelInfo schema
            self.model_info = {
                "model_version": metadata.get("version_id", self.artifacts_path.name),
                "trained_at": metadata.get("trained_at", "unknown"),
                "auc_roc": float(metrics.get("roc_auc", 0.0)) if metrics else 0.0,
                "average_precision": float(metrics.get("average_precision", 0.0))
                if metrics
                else 0.0,
                # Default threshold for classification
                "threshold": 0.5,
                # This model is trained for early prediction mode
                "early_warning": True,
                "feature_count": len(features),
            }

            self.features = features

            # -----------------------------
            # NEW: Load SHAP explainer + background (if present)
            # -----------------------------
            if explainer_path.exists():
                try:
                    self.explainer = joblib.load(explainer_path)
                    logger.info("SHAP explainer loaded.")
                except Exception as e:
                    logger.warning(f"Failed to load SHAP explainer: {e}")
                    self.explainer = None
            else:
                logger.warning("SHAP explainer not found; explanations will be disabled.")
                self.explainer = None

            if background_path.exists():
                try:
                    self.background = np.load(background_path)
                except Exception as e:
                    logger.warning(f"Failed to load SHAP background data: {e}")
                    self.background = None
            else:
                self.background = None

            self.model_loaded = True

            logger.info(
                f"Model loaded from '{self.artifacts_path.name}' "
                f"with {len(self.features)} features"
            )

        except Exception as e:
            logger.error(f"Error loading model: {str(e)}")
            raise

    def get_model_info(self) -> ModelInfo:
        if not self.model_loaded or self.model_info is None or self.features is None:
            raise RuntimeError("Model not loaded")

        return ModelInfo(
            version=self.model_info.get("model_version", "unknown"),
            trained_at=self.model_info.get("trained_at", "unknown"),
            auc_roc=self.model_info.get("auc_roc", 0.0),
            average_precision=self.model_info.get("average_precision", 0.0),
            threshold=self.model_info.get("threshold", 0.5),
            early_warning=self.model_info.get("early_warning", True),
            feature_count=len(self.features),
        )

    # ---------------------------------------------------
    # Version listing / switching (for admin API)
    # ---------------------------------------------------
    def list_versions(self) -> List[dict[str, Any]]:
        """
        Return raw version info for all saved models.
        Each item: { id, is_active, info: {...} }
        """
        versions: List[dict[str, Any]] = []
        current_id = self.artifacts_path.name if self.artifacts_path else None

        for version_dir in self._discover_versions():
            metadata_path = version_dir / "metadata.json"
            if not metadata_path.exists():
                continue

            try:
                with metadata_path.open("r", encoding="utf-8") as f:
                    metadata = json.load(f)
            except Exception as e:
                logger.warning(f"Failed to read {metadata_path}: {e}")
                continue

            features = metadata.get("features", []) or []
            metrics = metadata.get("metrics", {}) or {}

            info_dict = {
                "version": metadata.get("version_id", version_dir.name),
                "trained_at": metadata.get("trained_at", "unknown"),
                "auc_roc": float(metrics.get("roc_auc", 0.0)) if metrics else 0.0,
                "average_precision": float(metrics.get("average_precision", 0.0))
                if metrics
                else 0.0,
                "threshold": 0.5,
                "early_warning": True,  # all new models are early-warning models
                "feature_count": len(features),
            }

            versions.append(
                {
                    "id": version_dir.name,
                    "is_active": version_dir.name == current_id,
                    "info": info_dict,
                }
            )

        return versions

    async def switch_version(self, version_id: str) -> ModelInfo:
        """
        Switch active version to the given version_id and reload the model.
        """
        target_dir = self.artifacts_root / version_id
        if not target_dir.is_dir():
            raise RuntimeError(f"Model version '{version_id}' not found")

        # Update pointer file
        self.active_version_file.write_text(version_id, encoding="utf-8")

        # Reload model from that version
        self.artifacts_path = target_dir
        self.model_loaded = False
        await self.load_model()
        return self.get_model_info()

    # ---------------------------------------------------
    # Prediction methods
    # ---------------------------------------------------
    async def predict_single(self, features: Dict[str, float]) -> PredictionResponse:
        if not self.model_loaded:
            raise RuntimeError("Model not loaded")

        X = self._prepare_features(features)
        X_scaled = self.scaler.transform(X)
        probability = float(self.model.predict_proba(X_scaled)[0, 1])
        threshold = self.model_info.get("threshold", 0.5) if self.model_info else 0.5
        prediction = probability >= threshold

        risk_level, recommendation = self._get_risk_assessment(probability)

        # -----------------------------
        # SHAP: compute explanation (if explainer is available)
        # -----------------------------
        explanation_payload = None
        shap_vec = self._compute_shap_values(X_scaled)

        if shap_vec is not None and self.features is not None:
            shap_list = [float(v) for v in shap_vec]

            # sort indices by absolute impact
            indices = sorted(
                range(len(shap_list)),
                key=lambda i: abs(shap_list[i]),
                reverse=True,
            )

            contributions: List[FeatureContribution] = []
            for idx in indices:
                feat_name = self.features[idx]
                sv = shap_list[idx]
                direction = "increased" if sv > 0 else "decreased"
                desc = (
                    f"{feat_name.replace('_', ' ')} {direction} "
                    f"the predicted achievement likelihood (SHAP={sv:.3f})."
                )
                contributions.append(
                    FeatureContribution(
                        feature=feat_name,
                        shap_value=sv,
                        effect_description=desc,
                    )
                )

            reasoning_text = self._build_reasoning_text(self.features, shap_list)

            explanation_payload = ExplanationPayload(
                features=self.features,
                shap_values=shap_list,
                contributions_sorted=contributions,
                reasoning_text=reasoning_text,
            )

        return PredictionResponse(
            prediction=bool(prediction),
            probability=probability,
            risk_level=risk_level,
            recommendation=recommendation,
            explanation=explanation_payload,
        )

    async def predict_batch(self, students: List[Dict[str, Any]]) -> List[PredictionResponse]:
        if not self.model_loaded:
            raise RuntimeError("Model not loaded")

        results: List[PredictionResponse] = []
        for student in students:
            result = await self.predict_single(student["features"])
            result.student_id = student.get("student_id")
            result.course_id = student.get("course_id")
            result.clo_id = student.get("clo_id")
            results.append(result)

        return results

    # ---------------------------------------------------
    # Helpers
    # ---------------------------------------------------
    def _prepare_features(self, features: Dict[str, float]) -> pd.DataFrame:
        """
        Build a single-row DataFrame in the exact feature order
        the model was trained on. Missing features are filled with 0.0.
        """
        if self.features is None:
            raise RuntimeError("Model features not loaded")

        X = pd.DataFrame(columns=self.features)
        for feature in self.features:
            X[feature] = [features.get(feature, 0.0)]

        # Coerce all to numeric
        for col in X.columns:
            X[col] = pd.to_numeric(X[col], errors="coerce").fillna(0.0)

        return X

    def _get_risk_assessment(self, probability: float) -> tuple[str, str]:
        """
        Map probability of CLO achievement to risk level and recommendation.
        Note: because this is EARLY mode, UI may also display coverage / confidence.
        """
        if probability >= 0.7:
            return "low", "Student is on track based on current evidence. Continue monitoring."
        elif probability >= 0.5:
            return "medium", "Student may need additional support. Schedule a check-in and monitor future assessments."
        elif probability >= 0.3:
            return "high", "Student is at risk of not achieving this CLO. Recommend targeted intervention and extra practice."
        else:
            return "critical", "Student is in critical risk zone. Immediate intervention and close academic follow-up are recommended."

    # -----------------------------
    # NEW: SHAP helper methods
    # -----------------------------
    def _compute_shap_values(self, X_scaled: np.ndarray) -> np.ndarray | None:
        """
        Compute SHAP values for a single scaled sample.
        Returns a 1D array (n_features,) or None if explainer is missing.
        """
        if self.explainer is None:
            return None

        try:
            shap_values = self.explainer.shap_values(X_scaled)

            # shap_values may be:
            # - ndarray (n_samples, n_features)
            # - list of arrays (multi-class)
            if isinstance(shap_values, list):
                # For binary logistic regression, prefer class 1 if present
                if len(shap_values) > 1:
                    shap_values = shap_values[1]
                else:
                    shap_values = shap_values[0]

            # Now shap_values is (n_samples, n_features)
            return shap_values[0]
        except Exception as e:
            logger.warning(f"Failed to compute SHAP values: {e}")
            return None

    @staticmethod
    def _build_reasoning_text(
        features: List[str],
        shap_values: List[float],
        top_k: int = 5,
    ) -> str:
        """
        Build a simple human-readable explanation like:
        "High attendance_pct increased the chance, but low avg_mapped_pct decreased it."
        """
        if not shap_values:
            return "No explanation available."

        indices = sorted(
            range(len(shap_values)),
            key=lambda i: abs(shap_values[i]),
            reverse=True,
        )[:top_k]

        parts: List[str] = []
        for i in indices:
            feat = features[i]
            val = shap_values[i]
            direction = "increased" if val > 0 else "decreased"
            parts.append(
                f"{feat.replace('_', ' ')} {direction} the predicted achievement likelihood (SHAP={val:.3f})."
            )

        return " ".join(parts) if parts else "No strong feature impacts detected."
