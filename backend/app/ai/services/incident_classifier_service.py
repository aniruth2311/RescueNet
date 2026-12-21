"""
RescueNet Incident Classifier Service
Phase 8: AI & Machine Learning Intelligence - Module 8.3
"""

import json
from pathlib import Path
from typing import Dict, Any, Optional
import joblib
from fastapi import HTTPException, status

BASE_DIR = Path(__file__).resolve().parent.parent
ARTIFACT_PATHS = [
    BASE_DIR / "artifacts" / "incident_classifier.joblib",
    BASE_DIR / "models" / "incident_classifier.joblib"
]
METADATA_PATH = BASE_DIR / "artifacts" / "incident_classifier_metadata.json"


class IncidentClassifierService:
    """
    Service for loading and executing the incident category classification pipeline.
    """
    _instance: Optional["IncidentClassifierService"] = None
    _model = None
    _metadata: Optional[Dict[str, Any]] = None

    @classmethod
    def get_instance(cls) -> "IncidentClassifierService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self._load_model()

    def _load_model(self):
        """
        Locate and load the trained pipeline from disk.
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
            # Failure to load
            self._model = None

    def is_available(self) -> bool:
        """
        Return True if model artifact exists and is successfully loaded.
        """
        if self._model is None:
            self._load_model()
        return self._model is not None

    def get_metadata(self) -> Optional[Dict[str, Any]]:
        return self._metadata

    def classify(self, description: str) -> Dict[str, Any]:
        """
        Predict disaster category from incident text.
        """
        if not self.is_available():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Incident classification model is currently unavailable. Model training may be pending."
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

            # Extract class probability
            if hasattr(self._model, "predict_proba"):
                probs = self._model.predict_proba([cleaned_text])[0]
                prob_dict = {cls: round(float(probs[i]), 4) for i, cls in enumerate(classes)}
                pred_idx = classes.index(prediction)
                confidence = round(float(probs[pred_idx]), 4)
            else:
                prob_dict = {prediction: 1.0}
                confidence = 1.0

            return {
                "predicted_disaster_type": str(prediction),
                "confidence": confidence,
                "model_name": (
                    self._metadata.get("model_name", "RescueNet Incident Classifier")
                    if self._metadata
                    else "RescueNet Incident Classifier"
                ),
                "is_synthetic_model": True,
                "disclaimer": (
                    "Prediction is an experimental suggestion based on synthetic training data. "
                    "Must be reviewed by human administrators."
                ),
                "all_probabilities": prob_dict
            }

        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="An internal error occurred while generating the incident classification."
            )
