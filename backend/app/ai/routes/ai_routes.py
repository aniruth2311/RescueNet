
"""
RescueNet AI Routes
Endpoints for AI and Machine Learning Intelligence
"phase": "Phase 8 - Module 8.7 (AI Chatbot Backend)","""

from pathlib import Path
from typing import Dict, Any

from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app import models
from app.dependencies import get_current_user

from app.ai.schemas.ai_schemas import (
    IncidentClassificationRequest,
    IncidentClassificationResponse,
    SeverityPredictionRequest,
    SeverityPredictionResponse,
    RiskPredictionRequest,
    RiskPredictionResponse,
    IncidentAnalysisRequest,
    IncidentAnalysisResponse,
        ChatbotMessageRequest,
    ChatbotMessageResponse,
)

from app.ai.services.incident_analysis_service import IncidentAnalysisService
from app.ai.services.incident_classifier_service import IncidentClassifierService
from app.ai.services.severity_predictor_service import SeverityPredictorService
from app.ai.services.risk_predictor_service import RiskPredictorService
from app.ai.services.chatbot_service import ChatbotService
from app.ai.services.knowledge_retrieval_service import KnowledgeRetrievalService

router = APIRouter(
    prefix="/ai",
    tags=["AI Intelligence"]
)

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
ARTIFACTS_DIR = BASE_DIR / "artifacts"


def check_library_availability() -> Dict[str, Any]:
    """
    Check installed status and versions of required AI/ML libraries.
    """
    libraries = {}

    for lib_name in ["sklearn", "pandas", "numpy", "joblib"]:
        try:
            mod = __import__(lib_name)
            version = getattr(mod, "__version__", "installed")

            libraries[lib_name] = {
                "available": True,
                "version": version
            }

        except ImportError:
            libraries[lib_name] = {
                "available": False,
                "version": None
            }

    return libraries


def check_models_availability() -> Dict[str, Any]:
    """
    Check trained AI model availability and readiness.
    """

    # 1. Incident Classifier
    classifier_service = IncidentClassifierService.get_instance()
    is_classifier_ready = classifier_service.is_available()
    classifier_meta = classifier_service.get_metadata() or {}

    classifier_status = {
        "loaded": is_classifier_ready,
        "artifact_present": is_classifier_ready,
        "status": "ready" if is_classifier_ready else "pending_training"
    }

    if is_classifier_ready:
        classifier_status["model_name"] = classifier_meta.get(
            "model_name",
            "RescueNet Incident Classifier"
        )

        classifier_status["algorithm"] = classifier_meta.get(
            "algorithm",
            "TfidfVectorizer + LogisticRegression"
        )

        classifier_status["supported_categories"] = classifier_meta.get(
            "supported_categories",
            []
        )

        if "metrics" in classifier_meta:
            classifier_status["accuracy"] = classifier_meta["metrics"].get(
                "accuracy"
            )

    # 2. Severity Predictor
    severity_service = SeverityPredictorService.get_instance()
    is_severity_ready = severity_service.is_available()
    severity_meta = severity_service.get_metadata() or {}

    severity_status = {
        "loaded": is_severity_ready,
        "artifact_present": is_severity_ready,
        "status": "ready" if is_severity_ready else "pending_training"
    }

    if is_severity_ready:
        severity_status["model_name"] = severity_meta.get(
            "model_name",
            "RescueNet Severity Predictor"
        )

        severity_status["algorithm"] = severity_meta.get(
            "algorithm",
            "TfidfVectorizer + LogisticRegression"
        )

        severity_status["supported_classes"] = severity_meta.get(
            "supported_classes",
            []
        )

        if "metrics" in severity_meta:
            severity_status["accuracy"] = severity_meta["metrics"].get(
                "accuracy"
            )

    # 3. Risk Predictor
    risk_service = RiskPredictorService.get_instance()
    is_risk_ready = risk_service.is_available()
    risk_meta = risk_service.get_metadata() or {}

    risk_status = {
        "loaded": is_risk_ready,
        "artifact_present": is_risk_ready,
        "status": "ready" if is_risk_ready else "pending_training"
    }

    if is_risk_ready:
        risk_status["model_name"] = risk_meta.get(
            "model_name",
            "RescueNet Disaster Risk Predictor"
        )

        risk_status["algorithm"] = risk_meta.get(
            "algorithm",
            "ColumnTransformer + RandomForestClassifier"
        )

        risk_status["supported_classes"] = risk_meta.get(
            "supported_risk_classes",
            []
        )

        if "metrics" in risk_meta:
            risk_status["accuracy"] = risk_meta["metrics"].get(
                "accuracy"
            )

    return {
        "incident_classifier": classifier_status,
        "severity_predictor": severity_status,
        "risk_predictor": risk_status
    }


@router.get(
    "/health",
    status_code=status.HTTP_200_OK,
    summary="AI Module Health Check"
)
def ai_health():
    """
    Return AI/ML library availability and model readiness.
    """

    ml_libraries = check_library_availability()
    models_status = check_models_availability()
    # Chatbot knowledge base readiness
    chatbot_status = {
        "ready": False,
        "status": "unavailable"
    }

    try:
        knowledge_service = KnowledgeRetrievalService.get_instance()
        knowledge_metadata = knowledge_service.get_metadata()

        chatbot_status = {
            "ready": True,
            "status": "ready",
            "knowledge_base": knowledge_metadata
        }

    except Exception as exc:
        chatbot_status = {
            "ready": False,
            "status": "unavailable",
            "error": str(exc)
        }
    all_libs_installed = all(
        info["available"]
        for info in ml_libraries.values()
    )

    classifier_ready = models_status["incident_classifier"]["loaded"]
    severity_ready = models_status["severity_predictor"]["loaded"]
    risk_ready = models_status["risk_predictor"]["loaded"]

    all_models_ready = (
        classifier_ready
        and severity_ready
        and risk_ready
    )

    return {
        "status": "online",
        "module": "RescueNet AI Intelligence Layer",
        "phase": "Phase 8 - Module 8.7 (AI Chatbot Backend)",
        "model_training_completed": all_models_ready,

        "training_status_message": (
            "All three core machine learning models are trained, "
            "validated on synthetic datasets, and active. "
            "Unified incident analysis integration is available."
            if all_models_ready
            else "One or more core machine learning models remain pending training."
        ),

        "libraries": ml_libraries,
        "all_required_libraries_available": all_libs_installed,
        "models": models_status,
        "chatbot": chatbot_status
    }


@router.post(
    "/classify-incident",
    response_model=IncidentClassificationResponse,
    status_code=status.HTTP_200_OK,
    summary="Classify Incident Description into Disaster Category"
)
def classify_incident(
    payload: IncidentClassificationRequest,
    current_user=Depends(get_current_user)
):
    """
    Classify a written disaster report into one of seven
    supported disaster categories.

    Requires authentication.
    """

    service = IncidentClassifierService.get_instance()

    result = service.classify(payload.description)

    return result


@router.post(
    "/predict-severity",
    response_model=SeverityPredictionResponse,
    status_code=status.HTTP_200_OK,
    summary="Predict Disaster Incident Severity"
)
def predict_severity(
    payload: SeverityPredictionRequest,
    current_user=Depends(get_current_user)
):
    """
    Predict incident severity from its written description.

    Requires authentication.
    """

    service = SeverityPredictorService.get_instance()

    result = service.predict_severity(payload.description)

    return result


@router.post(
    "/predict-risk",
    response_model=RiskPredictionResponse,
    status_code=status.HTTP_200_OK,
    summary="Predict Multi-Variable Disaster Risk Level"
)
def predict_risk(
    payload: RiskPredictionRequest,
    current_user=Depends(get_current_user)
):
    """
    Predict composite disaster risk using environmental,
    demographic, and historical factors.

    Requires authentication.
    """

    service = RiskPredictorService.get_instance()

    result = service.predict_risk(payload.model_dump())

    return result


@router.post(
    "/analyze-incident",
    response_model=IncidentAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Run Unified AI Incident Analysis"
)
def analyze_incident(
    payload: IncidentAnalysisRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    """
    Run incident classification, severity prediction,
    and risk prediction through one unified endpoint.

    If incident_id is supplied, the saved incident is loaded
    and its access permissions are checked.

    This endpoint does not modify incident records.
    """

    # Collect only fields explicitly supplied by the caller.
    supplied_data = payload.model_dump(exclude_unset=True)

    incident = None
    analysis_description = supplied_data.get("description")

    # -------------------------------------------------
    # 1. Load incident when an incident ID is supplied
    # -------------------------------------------------

    if payload.incident_id is not None:

        incident = (
            db.query(models.Incidents)
            .filter(
                models.Incidents.id == payload.incident_id
            )
            .first()
        )

        if incident is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Incident not found."
            )

        # USER: Can analyze only incidents reported by them.
        if current_user.role == "USER":

            if incident.reported_by != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You are not allowed to analyze this incident."
                )

        # RESCUE_TEAM: Can analyze only verified or in-progress incidents.
        elif current_user.role == "RESCUE_TEAM":

            if incident.status not in ["VERIFIED", "IN_PROGRESS"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=(
                        "Rescue teams can only analyze verified "
                        "or in-progress incidents."
                    )
                )

        # ADMIN: Can analyze any incident.
        elif current_user.role != "ADMIN":

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not allowed to analyze incidents."
            )

        # Always use the saved incident description.
        analysis_description = incident.description

    # -------------------------------------------------
    # 2. Validate the description
    # -------------------------------------------------

    if (
        not isinstance(analysis_description, str)
        or not analysis_description.strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "A non-empty incident description or "
                "valid incident ID is required."
            )
        )

    analysis_description = analysis_description.strip()

    # -------------------------------------------------
    # 3. Collect explicitly supplied risk parameters
    # -------------------------------------------------

    risk_keys = [
        "rainfall_mm",
        "water_level_m",
        "wind_speed_kmh",
        "earthquake_magnitude",
        "population_density",
        "vulnerability_index",
        "historical_frequency"
    ]

    risk_params = {
        key: supplied_data[key]
        for key in risk_keys
        if key in supplied_data
        and supplied_data[key] is not None
    }

    # -------------------------------------------------
    # 4. Determine disaster type
    # -------------------------------------------------

    disaster_type = supplied_data.get("disaster_type")

    # If not supplied, try to obtain it from the saved incident.
    if not disaster_type and incident is not None:

        disaster_type_record = (
            db.query(models.DisasterTypes)
            .filter(
                models.DisasterTypes.id == incident.disaster_type_id
            )
            .first()
        )

        if disaster_type_record is not None:
            disaster_type = disaster_type_record.name

    if disaster_type:
        risk_params["disaster_type"] = disaster_type

    # -------------------------------------------------
    # 5. Execute unified AI analysis
    # -------------------------------------------------

    service = IncidentAnalysisService.get_instance()

    result = service.analyze(
        description=analysis_description,
        incident_id=payload.incident_id,
        risk_params=risk_params
    )

    return result




# =========================================================
# AI CHATBOT ENDPOINT (MODULE 8.7)
# =========================================================

@router.post(
    "/chat",
    response_model=ChatbotMessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Chat with RescueNet AI Disaster Assistant"
)
def chat_with_rescuenet(
    payload: ChatbotMessageRequest,
    current_user=Depends(get_current_user)
):
    """
    Provide general disaster-related educational guidance
    using the local RescueNet knowledge base.

    Requires authentication.
    Does not store chat messages in the database.
    """

    service = ChatbotService.get_instance()

    try:
        result = service.chat(payload.message)

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc)
        )

    return result

