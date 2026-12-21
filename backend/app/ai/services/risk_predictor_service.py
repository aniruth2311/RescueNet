"""
RescueNet Disaster Risk Predictor Service
Phase 8: AI & Machine Learning Intelligence - Module 8.5
"""

import json
from pathlib import Path
from typing import Dict, Any, Optional
import pandas as pd
import joblib
from fastapi import HTTPException, status

BASE_DIR = Path(__file__).resolve().parent.parent
ARTIFACT_PATHS = [
    BASE_DIR / "artifacts" / "risk_predictor.joblib",
    BASE_DIR / "models" / "risk_predictor.joblib"
]
METADATA_PATH = BASE_DIR / "artifacts" / "risk_predictor_metadata.json"

FEATURE_COLUMNS = [
    "rainfall_mm",
    "water_level_m",
    "wind_speed_kmh",
    "earthquake_magnitude",
    "population_density",
    "vulnerability_index",
    "historical_frequency",
    "disaster_type"
]


class RiskPredictorService:
    """
    Service for loading and executing the multi-variable disaster risk prediction pipeline.
    """
    _instance: Optional["RiskPredictorService"] = None
    _model = None
    _metadata: Optional[Dict[str, Any]] = None

    @classmethod
    def get_instance(cls) -> "RiskPredictorService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self._load_model()

    def _load_model(self):
        """
        Locate and load the trained risk model pipeline from disk.
        """
        model_path = None
        for p in ARTIFACT_PATHS:
            if p.is_file():
                model_path = p
                break

        if model_path is None:
            self._model = None
            return

        try:
            self._model = joblib.load(model_path)
            if METADATA_PATH.is_file():
                with open(METADATA_PATH, "r", encoding="utf-8") as f:
                    self._metadata = json.load(f)
        except Exception:
            self._model = None

    def is_available(self) -> bool:
        """
        Return True if risk model artifact exists and is successfully loaded.
        """
        if self._model is None:
            self._load_model()
        return self._model is not None

    def get_metadata(self) -> Optional[Dict[str, Any]]:
        return self._metadata

    def predict_risk(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict disaster risk level (LOW, MEDIUM, HIGH, CRITICAL) from environmental,
        demographic, and disaster features.
        """
        if not self.is_available():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Disaster risk prediction model is currently unavailable. Model training may be pending."
            )

        # Build feature dictionary
        row = {}
        for col in FEATURE_COLUMNS:
            val = data.get(col)
            if val is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Missing required risk feature: '{col}'"
                )
            row[col] = val

        try:
            input_df = pd.DataFrame([row])
            prediction = self._model.predict(input_df)[0]
            classes = list(self._model.classes_)

            # Extract class probability distribution
            if hasattr(self._model, "predict_proba"):
                probs = self._model.predict_proba(input_df)[0]
                prob_dict = {cls: round(float(probs[i]), 4) for i, cls in enumerate(classes)}
                pred_idx = classes.index(prediction)
                confidence = round(float(probs[pred_idx]), 4)
            else:
                prob_dict = {prediction: 1.0}
                confidence = 1.0

            return {
                "predicted_risk_level": str(prediction),
                "confidence": confidence,
                "model_name": (
                    self._metadata.get("model_name", "RescueNet Disaster Risk Predictor")
                    if self._metadata
                    else "RescueNet Disaster Risk Predictor"
                ),
                "is_synthetic_model": True,
                "disclaimer": (
                    "Experimental algorithmic prediction based on synthetic data. "
                    "Official human assessment is required."
                ),
                "all_probabilities": prob_dict
            }

        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="An internal error occurred while generating the disaster risk prediction."
            )
