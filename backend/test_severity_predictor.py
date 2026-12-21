"""
Comprehensive Verification Test Suite for Phase 8, Module 8.4:
Disaster Severity Prediction Model and API
"""

import sys
import os
import json
from pathlib import Path

# Setup paths
BACKEND_DIR = Path(r"C:\RescueNet\backend")
sys.path.insert(0, str(BACKEND_DIR))
sys.path.insert(0, r"C:\Users\Lenovo\AppData\Local\Python\pythoncore-3.14-64\Lib\site-packages")
sys.path.insert(0, r"C:\RescueNet\backend\venv\Lib\site-packages")

# Set working directory to backend so database.py finds .env
os.chdir(str(BACKEND_DIR))

try:
    import main
    from app.ai.services.severity_predictor_service import SeverityPredictorService
    from app.ai.services.incident_classifier_service import IncidentClassifierService
    from app.ai.schemas.ai_schemas import SeverityPredictionRequest
    from app.ai.routes.ai_routes import predict_severity, ai_health
    from fastapi.exceptions import HTTPException

    print("=" * 70)
    print("RESCUENET PHASE 8 - MODULE 8.4 VERIFICATION TEST SUITE")
    print("=" * 70)

    # -------------------------------------------------------------
    # 1. Severity Model Artifact & Metadata Verification
    # -------------------------------------------------------------
    print("\n--- 1. Severity Model Artifact & Metadata Verification ---")
    sev_service = SeverityPredictorService.get_instance()
    is_ready = sev_service.is_available()
    print(f"SeverityPredictorService ready: {is_ready}")
    assert is_ready is True, "Severity model artifact failed to load!"

    meta = sev_service.get_metadata()
    assert meta is not None, "Severity model metadata not found!"
    print(f"Model Name:        {meta.get('model_name')}")
    print(f"Algorithm:         {meta.get('algorithm')}")
    print(f"Accuracy:          {meta.get('metrics', {}).get('accuracy'):.4f}")
    print(f"Supported Classes: {meta.get('supported_classes')}")

    # -------------------------------------------------------------
    # 2. Prediction Test Across All Four Severity Classes
    # -------------------------------------------------------------
    print("\n--- 2. Predictions Across All 4 Severity Classes ---")
    test_cases = [
        (
            "LOW",
            "Minor waterlogging reported on street after light drizzle. Small puddles forming near drains, no structural harm."
        ),
        (
            "MEDIUM",
            "Continuous monsoon rain causing knee-deep water to enter ground floor compounds. Traffic moving slowly."
        ),
        (
            "HIGH",
            "Severe urban flooding inundating neighborhood with waist-deep water inside residences and cut off roads."
        ),
        (
            "CRITICAL",
            "Catastrophic flash flood sweeping through settlement. Single-story houses submerged to roofline with residents trapped."
        )
    ]

    for expected_sev, sample_text in test_cases:
        res = sev_service.predict_severity(sample_text)
        predicted = res["predicted_severity"]
        conf = res["confidence"]
        probs = res["all_probabilities"]

        print(f"  Input Expected [{expected_sev}] -> Predicted: {predicted:10s} (Confidence: {conf*100:.2f}%)")
        print(f"    Probabilities: {probs}")

        assert predicted == expected_sev, f"Mismatch: expected {expected_sev}, got {predicted}"
        assert 0.0 <= conf <= 1.0, f"Confidence {conf} out of range [0, 1]!"
        assert set(probs.keys()) == {"LOW", "MEDIUM", "HIGH", "CRITICAL"}, "Probability keys mismatch!"
        assert abs(sum(probs.values()) - 1.0) < 0.01, "Probabilities do not sum to ~1.0!"

    print("All 4 severity classes correctly predicted with valid probability distributions.")

    # -------------------------------------------------------------
    # 3. Input Validation Tests
    # -------------------------------------------------------------
    print("\n--- 3. Input Validation Tests ---")
    try:
        sev_service.predict_severity("")
        assert False, "Empty description should have raised error!"
    except HTTPException as e:
        print(f"  Empty description rejected: HTTP {e.status_code} ({e.detail})")
        assert e.status_code == 400

    try:
        sev_service.predict_severity("     \n\t   ")
        assert False, "Whitespace description should have raised error!"
    except HTTPException as e:
        print(f"  Whitespace description rejected: HTTP {e.status_code} ({e.detail})")
        assert e.status_code == 400

    # -------------------------------------------------------------
    # 4. Direct Endpoint Simulation
    # -------------------------------------------------------------
    print("\n--- 4. Endpoint Response Schema Verification ---")
    valid_payload = SeverityPredictionRequest(
        description="A severe earthquake has damaged several residential buildings and trapped residents."
    )

    class MockUser:
        id = 1
        role = "USER"
        status = "ACTIVE"
        name = "Test Citizen"

    api_resp = predict_severity(payload=valid_payload, current_user=MockUser())
    print("  Direct endpoint response:")
    print(f"    predicted_severity: {api_resp['predicted_severity']}")
    print(f"    confidence:         {api_resp['confidence']}")
    print(f"    model_name:         {api_resp['model_name']}")
    print(f"    is_synthetic_model: {api_resp['is_synthetic_model']}")
    print(f"    disclaimer:         {api_resp['disclaimer']}")
    print(f"    all_probabilities:  {api_resp['all_probabilities']}")

    assert api_resp["predicted_severity"] in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    assert api_resp["is_synthetic_model"] is True

    # -------------------------------------------------------------
    # 5. AI Health Check Verification
    # -------------------------------------------------------------
    print("\n--- 5. AI Health Check Verification ---")
    health = ai_health()
    print(f"  Module Status:      {health['status']}")
    print(f"  Phase:              {health['phase']}")
    print(f"  Classifier Status:  {health['models']['incident_classifier']['status']} (loaded: {health['models']['incident_classifier']['loaded']})")
    print(f"  Severity Status:    {health['models']['severity_predictor']['status']} (loaded: {health['models']['severity_predictor']['loaded']})")
    print(f"  Risk Status:        {health['models']['risk_predictor']['status']} (loaded: {health['models']['risk_predictor']['loaded']})")
    print(f"  Training Completed: {health['model_training_completed']}")

    assert health["models"]["incident_classifier"]["loaded"] is True
    assert health["models"]["severity_predictor"]["loaded"] is True
    assert health["models"]["risk_predictor"]["loaded"] is True
    assert health["model_training_completed"] is True

    # -------------------------------------------------------------
    # 6. Incident Classifier Regression Check
    # -------------------------------------------------------------
    print("\n--- 6. Incident Classifier Regression Check ---")
    clf_service = IncidentClassifierService.get_instance()
    clf_res = clf_service.classify("Severe bush fire spreading through pine trees and scrub.")
    print(f"  Classifier regression test: {clf_res['predicted_disaster_type']} (Confidence: {clf_res['confidence']*100:.2f}%)")
    assert clf_res["predicted_disaster_type"] == "Wildfire"

    # -------------------------------------------------------------
    # 7. Existing Core Health Checks
    # -------------------------------------------------------------
    print("\n--- 7. Existing Backend Health Checks ---")
    core_health = main.health_check()
    print(f"  GET /health:    {core_health['status']}")
    assert core_health["status"] == "healthy"

    db_health = main.database_health()
    print(f"  GET /db-health: {db_health['status']} (DB: {db_health['database']})")
    assert db_health["status"] == "connected"

    print("\n" + "=" * 70)
    print("ALL MODULE 8.4 TESTS PASSED SUCCESSFULLY!")
    print("=" * 70)

except Exception as e:
    print(f"\nTEST SUITE FAILED with error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
