
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import logging
from typing import List

from app.model.schemas import (
    PredictionRequest,
    PredictionResponse,
    BatchPredictionRequest,
    ModelInfo,
    ModelVersion,
    SwitchModelRequest,
)
from app.services.prediction_service import PredictionService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="CLO Prediction Microservice",
    description="Microservice for predicting Course Learning Outcome achievement",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

prediction_service = PredictionService()


@app.on_event("startup")
async def startup_event():
    try:
        await prediction_service.load_model()
        logger.info("Model loaded successfully")
    except Exception as e:
        logger.error(f"Failed to load model: {str(e)}")
        raise


@app.get("/")
async def root():
    return {"message": "CLO Prediction Microservice", "status": "healthy"}


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "model_loaded": prediction_service.model_loaded,
        "service": "clo-prediction",
    }


@app.get("/model/info", response_model=ModelInfo)
async def get_model_info():
    if not prediction_service.model_loaded:
        raise HTTPException(status_code=503, detail="Model not loaded")
    try:
        return prediction_service.get_model_info()
    except Exception as e:
        logger.error(f"Error getting model info: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# NEW: Versioning / admin endpoints
# -----------------------------
@app.get("/model/versions", response_model=List[ModelVersion])
async def list_model_versions():
    """
    List all saved model versions with basic metrics and active flag.
    """
    try:
        # Ensure we at least try to load a model once, so active version is known
        if not prediction_service.model_loaded:
            await prediction_service.load_model()

        versions_raw = prediction_service.list_versions()
        return [
            ModelVersion(
                id=v["id"],
                is_active=v["is_active"],
                info=ModelInfo(**v["info"]),
            )
            for v in versions_raw
        ]
    except Exception as e:
        logger.error(f"Error listing model versions: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/model/switch", response_model=ModelInfo)
async def switch_model(request: SwitchModelRequest):
    """
    Switch active model to the given version_id and reload it.
    """
    try:
        info = await prediction_service.switch_version(request.version_id)
        return info
    except Exception as e:
        logger.error(f"Error switching model: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/model/reload", response_model=ModelInfo)
async def reload_model():
    """
    Reload the currently active model version (from ACTIVE_VERSION.txt).
    """
    try:
        prediction_service.model_loaded = False
        await prediction_service.load_model()
        return prediction_service.get_model_info()
    except Exception as e:
        logger.error(f"Error reloading model: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# Prediction endpoints
# -----------------------------
@app.post("/predict", response_model=PredictionResponse)
async def predict_single(request: PredictionRequest):
    if not prediction_service.model_loaded:
        raise HTTPException(status_code=503, detail="Model not loaded")
    try:
        result = await prediction_service.predict_single(request.features)
        return result
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict/batch", response_model=List[PredictionResponse])
async def predict_batch(request: BatchPredictionRequest):
    if not prediction_service.model_loaded:
        raise HTTPException(status_code=503, detail="Model not loaded")
    try:
        results = await prediction_service.predict_batch(request.students)
        return results
    except Exception as e:
        logger.error(f"Batch prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
