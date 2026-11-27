from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional


class PredictionRequest(BaseModel):
    features: Dict[str, float] = Field(..., description="Student feature values")
    student_id: Optional[str] = None
    course_id: Optional[str] = None
    clo_id: Optional[str] = None


class BatchPredictionRequest(BaseModel):
    students: List[PredictionRequest]


# -----------------------------
# NEW: Explainability-related schemas
# -----------------------------
class FeatureContribution(BaseModel):
    feature: str
    shap_value: float
    effect_description: str


class ExplanationPayload(BaseModel):
    """
    Payload carrying SHAP-based explanation for a prediction.
    """
    features: List[str]                    # feature names in training order
    shap_values: List[float]               # raw SHAP values (same order)
    contributions_sorted: List[FeatureContribution]
    reasoning_text: str                    # human-readable explanation sentence


class PredictionResponse(BaseModel):
    prediction: bool
    probability: float
    risk_level: str
    recommendation: str
    student_id: Optional[str] = None
    course_id: Optional[str] = None
    clo_id: Optional[str] = None

    # NEW: explainable AI output (optional so old clients won't break)
    explanation: Optional[ExplanationPayload] = None


class ModelInfo(BaseModel):
    version: str
    trained_at: str
    auc_roc: float
    average_precision: float
    threshold: float
    early_warning: bool
    feature_count: int


# -----------------------------
# NEW: Versioning-related schemas
# -----------------------------
class ModelVersion(BaseModel):
    id: str                 # folder name, e.g. "model_20251127_013045"
    is_active: bool
    info: ModelInfo


class SwitchModelRequest(BaseModel):
    version_id: str
