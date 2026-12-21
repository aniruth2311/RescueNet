"""
RescueNet AI Pydantic Schemas
Phase 8: AI & Machine Learning Intelligence
"""

from typing import Optional, List, Dict, Any, Literal
from pydantic import BaseModel, Field, field_validator


class IncidentClassificationRequest(BaseModel):
    """
    Request payload for AI incident category classification.
    """
    description: str = Field(
        ...,
        min_length=3,
        max_length=2000,
        description="Written emergency description of the incident"
    )

    @field_validator("description")
    @classmethod
    def validate_description_not_empty(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Incident description cannot be empty or whitespace.")
        return trimmed


class IncidentClassificationResponse(BaseModel):
    """
    Response schema for AI incident category classification.
    """
    predicted_disaster_type: str = Field(
        ...,
        description="Suggested disaster category (e.g., Flood, Earthquake)"
    )
    confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Prediction probability/confidence score (0.0 to 1.0)"
    )
    model_name: str = Field(
        default="RescueNet Incident Classifier",
        description="Name of the classification model"
    )
    is_synthetic_model: bool = Field(
        default=True,
        description="Indicates whether model was trained on synthetic data"
    )
    disclaimer: str = Field(
        default="Prediction is an experimental suggestion based on synthetic training data.",
        description="Safety disclaimer for human-in-the-loop operation"
    )
    all_probabilities: Optional[Dict[str, float]] = Field(
        default=None,
        description="Probability distribution across all candidate categories"
    )


class SeverityPredictionRequest(BaseModel):
    """
    Request payload for AI disaster severity prediction.
    """
    description: str = Field(
        ...,
        min_length=3,
        max_length=2000,
        description="Written emergency description of the incident"
    )

    @field_validator("description")
    @classmethod
    def validate_description_not_empty(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Incident description cannot be empty or whitespace.")
        return trimmed


class SeverityPredictionResponse(BaseModel):
    """
    Response schema for AI disaster severity prediction.
    """
    predicted_severity: str = Field(
        ...,
        description="Predicted incident severity (LOW, MEDIUM, HIGH, CRITICAL)"
    )
    confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Prediction probability/confidence score (0.0 to 1.0)"
    )
    model_name: str = Field(
        default="RescueNet Severity Predictor",
        description="Name of the severity prediction model"
    )
    is_synthetic_model: bool = Field(
        default=True,
        description="Indicates whether model was trained on synthetic data"
    )
    disclaimer: str = Field(
        default="Experimental prediction based on synthetic training data. Human review is required.",
        description="Safety disclaimer for human-in-the-loop operation"
    )
    all_probabilities: Optional[Dict[str, float]] = Field(
        default=None,
        description="Probability distribution across all 4 severity levels"
    )


SUPPORTED_DISASTER_TYPES = [
    "Flood",
    "Earthquake",
    "Cyclone",
    "Wildfire",
    "Landslide",
    "Industrial Accident",
    "Building Collapse"
]


class RiskPredictionRequest(BaseModel):
    """
    Request payload for AI disaster risk prediction.
    """
    disaster_type: str = Field(
        ...,
        description="Disaster category (Flood, Earthquake, Cyclone, Wildfire, Landslide, Industrial Accident, Building Collapse)"
    )
    rainfall_mm: float = Field(
        default=0.0,
        ge=0.0,
        le=1000.0,
        description="24-hour rainfall in millimeters"
    )
    water_level_m: float = Field(
        default=0.0,
        ge=0.0,
        le=50.0,
        description="Flood or canal water level in meters"
    )
    wind_speed_kmh: float = Field(
        default=0.0,
        ge=0.0,
        le=400.0,
        description="Sustained wind speed in km/h"
    )
    earthquake_magnitude: float = Field(
        default=0.0,
        ge=0.0,
        le=10.0,
        description="Seismic magnitude on the Richter scale"
    )
    population_density: int = Field(
        default=5000,
        ge=0,
        le=200000,
        description="Estimated population density (persons per sq. km)"
    )
    vulnerability_index: float = Field(
        default=0.5,
        ge=0.0,
        le=1.0,
        description="Infrastructure and socio-economic vulnerability rating (0.0 to 1.0)"
    )
    historical_frequency: int = Field(
        default=2,
        ge=0,
        le=100,
        description="Historical incident count in this zone over past 5 years"
    )

    @field_validator("disaster_type")
    @classmethod
    def validate_disaster_type(cls, v: str) -> str:
        trimmed = v.strip()
        valid_map = {t.lower(): t for t in SUPPORTED_DISASTER_TYPES}
        if trimmed.lower() not in valid_map:
            raise ValueError(
                f"Unsupported disaster type '{v}'. Supported types: {SUPPORTED_DISASTER_TYPES}"
            )
        return valid_map[trimmed.lower()]


class RiskPredictionResponse(BaseModel):
    """
    Response schema for AI disaster risk prediction.
    """
    predicted_risk_level: str = Field(
        ...,
        description="Predicted composite risk tier (LOW, MEDIUM, HIGH, CRITICAL)"
    )
    confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Prediction probability/confidence score (0.0 to 1.0)"
    )
    model_name: str = Field(
        default="RescueNet Disaster Risk Predictor",
        description="Name of the risk prediction model"
    )
    is_synthetic_model: bool = Field(
        default=True,
        description="Indicates whether model was trained on synthetic data"
    )
    disclaimer: str = Field(
        default="Experimental algorithmic prediction based on synthetic data. Official human assessment is required.",
        description="Safety disclaimer for human-in-the-loop operation"
    )
    all_probabilities: Optional[Dict[str, float]] = Field(
        default=None,
        description="Probability distribution across all 4 risk levels"
    )


# =========================================================
# UNIFIED INCIDENT ANALYSIS SCHEMAS (MODULE 8.6)
# =========================================================

class IncidentAnalysisRequest(BaseModel):
    """
    Unified incident analysis request payload.
    Supports either a direct description, an existing incident ID, or both.
    """
    description: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Written emergency description of the incident"
    )
    incident_id: Optional[int] = Field(
        default=None,
        gt=0,
        description="Optional existing incident ID to retrieve description and context"
    )
    disaster_type: Optional[str] = Field(
        default=None,
        description="Optional disaster type for risk prediction"
    )
    rainfall_mm: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1000.0,
        description="Optional rainfall in mm"
    )
    water_level_m: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=50.0,
        description="Optional water level in m"
    )
    wind_speed_kmh: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=400.0,
        description="Optional wind speed in km/h"
    )
    earthquake_magnitude: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=10.0,
        description="Optional earthquake magnitude"
    )
    population_density: Optional[int] = Field(
        default=None,
        ge=0,
        le=200000,
        description="Optional population density"
    )
    vulnerability_index: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Optional vulnerability index"
    )
    historical_frequency: Optional[int] = Field(
        default=None,
        ge=0,
        le=100,
        description="Optional historical incident count"
    )


class PredictionDetail(BaseModel):
    """
    Individual prediction detail block.
    """
    status: Literal["available", "not_available", "failed"] = Field(
        ...,
        description="Readiness status of this specific model prediction"
    )
    predicted_value: Optional[str] = Field(
        default=None,
        description="Predicted category, severity, or risk level"
    )
    confidence: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Model confidence score (0.0 to 1.0)"
    )
    all_probabilities: Optional[Dict[str, float]] = Field(
        default=None,
        description="Probability distribution over classes"
    )
    model_name: Optional[str] = Field(
        default=None,
        description="Model identifier"
    )
    details: Optional[str] = Field(
        default=None,
        description="Descriptive message or reason if not available"
    )


class IncidentAnalysisResponse(BaseModel):
    """
    Unified incident analysis response aggregating all three AI models.
    """
    analysis_status: Literal["success", "partial_success", "failed"] = Field(
        ...,
        description="Overall execution status of the analysis pipeline"
    )
    incident_id: Optional[int] = Field(
        default=None,
        description="Analyzed incident ID if provided"
    )
    incident_classification: PredictionDetail = Field(
        ...,
        description="Predicted disaster category"
    )
    severity_prediction: PredictionDetail = Field(
        ...,
        description="Predicted incident severity"
    )
    risk_prediction: PredictionDetail = Field(
        ...,
        description="Predicted disaster risk rating"
    )
    human_review_required: bool = Field(
        default=True,
        description="Mandatory requirement for human verification of AI suggestions"
    )
    synthetic_data_warning: str = Field(
        default="All predictions are experimental algorithmic suggestions derived from synthetic training data.",
        description="Synthetic data transparency notice"
    )
    disclaimer: str = Field(
        default=(
            "AI suggestions must be verified by authorized emergency management personnel. "
            "System will not automatically alter verified incident fields, status, or priority."
        ),
        description="Operational and legal disclaimer"
    )




# =========================================================
# CHATBOT SCHEMAS (MODULE 8.7)
# =========================================================

class ChatbotMessageRequest(BaseModel):
    """
    Request payload for the RescueNet AI chatbot.
    """

    message: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="User's disaster-related chatbot message"
    )

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        cleaned = value.strip()

        if not cleaned:
            raise ValueError(
                "Chat message cannot be empty or whitespace."
            )

        return cleaned


class ChatbotSource(BaseModel):
    """
    Knowledge-base source used to generate a chatbot response.
    """

    id: str = Field(
        ...,
        description="Knowledge-base disaster identifier"
    )

    name: str = Field(
        ...,
        description="Disaster category name"
    )

    relevance_score: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Knowledge retrieval matching score, not ML confidence"
    )


class ChatbotMessageResponse(BaseModel):
    """
    Structured response returned by the RescueNet chatbot.
    """

    success: bool = Field(
        default=True
    )

    message: str = Field(
        ...,
        description="Original validated user message"
    )

    answer: str = Field(
        ...,
        description="Chatbot-generated educational response"
    )

    sources: List[ChatbotSource] = Field(
        default_factory=list,
        description="Knowledge-base sources used"
    )

    knowledge_found: bool = Field(
        default=False
    )

    safety: Dict[str, Any] = Field(
        ...,
        description="Safety detection results and warnings"
    )

    human_review_required: bool = Field(
        default=True,
        description="Whether human review is required"
    )

    chatbot_version: str = Field(
        default="1.0.0"
    )
