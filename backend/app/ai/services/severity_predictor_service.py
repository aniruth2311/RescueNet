"""
RescueNet Severity Predictor Service
Phase 8: AI & Machine Learning Intelligence - Module 8.4
"""

import json
from pathlib import Path
from typing import Dict, Any, Optional
import joblib
from fastapi import HTTPException, status

BASE_DIR = Path(__file__).resolve().parent.parent
ARTIFACT_PATHS = [
    BASE_DIR / "artifacts" / "severity_predictor.joblib",
    BASE_DIR / "models" / "severity_predictor.joblib"
]
METADATA_PATH = BASE_DIR / "artifacts" / "severity_predictor_metadata.json"


class SeverityPredictorService:
    """
    Service for loading and executing the disaster severity prediction pipeline.
    """
    _instance: Optional["SeverityPredictorService"] = None
    _model = None
    _metadata: Optional[Dict[str, Any]] = None

    @classmethod
    def get_instance(cls) -> "SeverityPredictorService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self._load_model()

    def _load_model(self):
        """
        Locate and load the trained severity model pipeline from disk.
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
        Return True if severity model artifact exists and is successfully loaded.
        """
        if self._model is None:
            self._load_model()
        return self._model is not None

    def get_metadata(self) -> Optional[Dict[str, Any]]:
        return self._metadata

    def predict_severity(self, description: str) -> Dict[str, Any]:
        """
        Predict disaster severity (LOW, MEDIUM, HIGH, CRITICAL) from incident text.
        """
        if not self.is_available():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Severity prediction model is currently unavailable. Model training may be pending."
            )

        cleaned_text = description.strip()
        if not cleaned_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incident description cannot be empty."
            )

        try:
            prediction = self._model.predict([cleaned_text])[0]
            classes = list(self._model.classes_)

            # Extract class probability distribution
            if hasattr(self._model, "predict_proba"):
                probs = self._model.predict_proba([cleaned_text])[0]
                prob_dict = {cls: round(float(probs[i]), 4) for i, cls in enumerate(classes)}
                pred_idx = classes.index(prediction)
                confidence = round(float(probs[pred_idx]), 4)
            else:
                prob_dict = {prediction: 1.0}
                confidence = 1.0

            return {
                "predicted_severity": str(prediction),
                "confidence": confidence,
                "model_name": (
                    self._metadata.get("model_name", "RescueNet Severity Predictor")
                    if self._metadata
                    else "RescueNet Severity Predictor"
                ),
                "is_synthetic_model": True,
                "disclaimer": (
                    "Experimental prediction based on synthetic training data. "
                    "Human review is required."
                ),
                "all_probabilities": prob_dict
            }

        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="An internal error occurred while generating the severity prediction."
            )
