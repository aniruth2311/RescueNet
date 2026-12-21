
"""
RescueNet Unified Incident Analysis Service
Phase 8: AI & Machine Learning Intelligence - Module 8.6

Coordinates three local AI models:
1. Incident Category Classification
2. Incident Severity Prediction
3. Multi-Variable Disaster Risk Prediction

All predictions are advisory and require human review.
No incident records are modified or persisted.
"""

from typing import Dict, Any, Optional

from app.ai.services.incident_classifier_service import (
    IncidentClassifierService,
)
from app.ai.services.severity_predictor_service import (
    SeverityPredictorService,
)
from app.ai.services.risk_predictor_service import (
    RiskPredictorService,
)


REQUIRED_RISK_NUMERICAL_KEYS = [
    "rainfall_mm",
    "water_level_m",
    "wind_speed_kmh",
    "earthquake_magnitude",
    "population_density",
    "vulnerability_index",
    "historical_frequency",
]


class IncidentAnalysisService:
    """Coordinates the three AI prediction services."""

    _instance: Optional["IncidentAnalysisService"] = None

    @classmethod
    def get_instance(cls) -> "IncidentAnalysisService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self.classifier_service = IncidentClassifierService.get_instance()
        self.severity_service = SeverityPredictorService.get_instance()
        self.risk_service = RiskPredictorService.get_instance()

    @staticmethod
    def _empty_detail(status: str, model_name: str, details: str) -> Dict[str, Any]:
        return {
            "status": status,
            "predicted_value": None,
            "confidence": None,
            "all_probabilities": None,
            "model_name": model_name,
            "details": details,
        }

    def analyze(
        self,
        description: str,
        incident_id: Optional[int] = None,
        risk_params: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Execute classification, severity, and optional risk prediction.

        Risk prediction requires all seven numerical inputs explicitly.
        Missing measurements are never replaced with assumed defaults.
        """

        description = description.strip() if isinstance(description, str) else ""

        # 1. Incident category classification
        clf_detail = self._empty_detail(
            "not_available",
            "RescueNet Incident Classifier",
            "Incident description is required for classification.",
        )
        predicted_category = None

        if description:
            try:
                clf_res = self.classifier_service.classify(description)
                predicted_category = clf_res["predicted_disaster_type"]

                clf_detail = {
                    "status": "available",
                    "predicted_value": predicted_category,
                    "confidence": clf_res["confidence"],
                    "all_probabilities": clf_res.get("all_probabilities"),
                    "model_name": clf_res.get(
                        "model_name", "RescueNet Incident Classifier"
                    ),
                    "details": "Incident category classified successfully.",
                }
            except Exception:
                clf_detail = self._empty_detail(
                    "failed",
                    "RescueNet Incident Classifier",
                    "Classification could not be completed. Check model availability.",
                )

        # 2. Incident severity prediction
        sev_detail = self._empty_detail(
            "not_available",
            "RescueNet Severity Predictor",
            "Incident description is required for severity prediction.",
        )

        if description:
            try:
                sev_res = self.severity_service.predict_severity(description)

                sev_detail = {
                    "status": "available",
                    "predicted_value": sev_res["predicted_severity"],
                    "confidence": sev_res["confidence"],
                    "all_probabilities": sev_res.get("all_probabilities"),
                    "model_name": sev_res.get(
                        "model_name", "RescueNet Severity Predictor"
                    ),
                    "details": "Severity predicted successfully.",
                }
            except Exception:
                sev_detail = self._empty_detail(
                    "failed",
                    "RescueNet Severity Predictor",
                    "Severity prediction could not be completed. Check model availability.",
                )

        # 3. Multi-variable disaster risk prediction
        risk_detail = self._empty_detail(
            "not_available",
            "RescueNet Disaster Risk Predictor",
            "Risk prediction requires all seven explicit numerical inputs.",
        )

        params = risk_params or {}

        missing_inputs = [
            key
            for key in REQUIRED_RISK_NUMERICAL_KEYS
            if params.get(key) is None
        ]

        # Do not infer a disaster category if classification failed.
        disaster_type = params.get("disaster_type")
        if disaster_type is None:
            disaster_type = predicted_category

        if missing_inputs:
            risk_detail["details"] = (
                "Risk prediction not performed. Missing numerical inputs: "
                + ", ".join(missing_inputs)
                + ". Supply all seven environmental and contextual values."
            )

        elif not disaster_type:
            risk_detail["details"] = (
                "Risk prediction not performed because no valid disaster "
                "category was supplied or successfully classified."
            )

        else:
            try:
                # Explicit None checks preserve legitimate zero values.
                risk_payload = {
                    "disaster_type": disaster_type,
                    "rainfall_mm": float(params["rainfall_mm"]),
                    "water_level_m": float(params["water_level_m"]),
                    "wind_speed_kmh": float(params["wind_speed_kmh"]),
                    "earthquake_magnitude": float(
                        params["earthquake_magnitude"]
                    ),
                    "population_density": int(
                        params["population_density"]
                    ),
                    "vulnerability_index": float(
                        params["vulnerability_index"]
                    ),
                    "historical_frequency": int(
                        params["historical_frequency"]
                    ),
                }

                risk_res = self.risk_service.predict_risk(risk_payload)

                risk_detail = {
                    "status": "available",
                    "predicted_value": risk_res["predicted_risk_level"],
                    "confidence": risk_res["confidence"],
                    "all_probabilities": risk_res.get("all_probabilities"),
                    "model_name": risk_res.get(
                        "model_name", "RescueNet Disaster Risk Predictor"
                    ),
                    "details": (
                        "Multi-variable risk prediction completed using "
                        "the explicitly supplied inputs."
                    ),
                }

            except Exception:
                risk_detail = self._empty_detail(
                    "failed",
                    "RescueNet Disaster Risk Predictor",
                    "Risk prediction could not be completed. "
                    "Check the supplied inputs and model availability.",
                )

        # 4. Overall pipeline status
        prediction_details = [
            clf_detail,
            sev_detail,
            risk_detail,
        ]

        available_count = sum(
            detail["status"] == "available"
            for detail in prediction_details
        )

        failed_count = sum(
            detail["status"] == "failed"
            for detail in prediction_details
        )

        if available_count == 3:
            analysis_status = "success"
        elif available_count > 0:
            analysis_status = "partial_success"
        else:
            analysis_status = "failed"

        return {
            "analysis_status": analysis_status,
            "incident_id": incident_id,
            "incident_classification": clf_detail,
            "severity_prediction": sev_detail,
            "risk_prediction": risk_detail,
            "human_review_required": True,
            "synthetic_data_warning": (
                "All predictions are experimental algorithmic suggestions "
                "derived from synthetic training data."
            ),
            "disclaimer": (
                "AI suggestions must be verified by authorized emergency "
                "management personnel. The system will not automatically "
                "alter verified incident fields, status, or priority."
            ),
        }
