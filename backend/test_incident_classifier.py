"""
Comprehensive Verification Test Suite for Phase 8, Module 8.3:
Incident Category Classification Model and API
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
    from app.ai.services.incident_classifier_service import IncidentClassifierService
    from app.security import create_access_token
    from app.ai.routes.ai_routes import ai_health
    from fastapi.exceptions import HTTPException

    print("=" * 70)
    print("RESCUENET PHASE 8 - MODULE 8.3 VERIFICATION TEST SUITE")
    print("=" * 70)

    # -------------------------------------------------------------
    # 1. Model Artifact Loading Test
    # -------------------------------------------------------------
    print("\n--- 1. Model Artifact & Metadata Verification ---")
    service = IncidentClassifierService.get_instance()
    is_ready = service.is_available()
    print(f"IncidentClassifierService ready: {is_ready}")
    assert is_ready is True, "Model artifact failed to load!"

    meta = service.get_metadata()
    assert meta is not None, "Model metadata not found!"
    print(f"Model Name:       {meta.get('model_name')}")
    print(f"Algorithm:        {meta.get('algorithm')}")
    print(f"Accuracy:         {meta.get('metrics', {}).get('accuracy'):.4f}")
    print(f"Supported Types:  {meta.get('supported_categories')}")

    # -------------------------------------------------------------
    # 2. Prediction Test for All 7 Disaster Categories
    # -------------------------------------------------------------
    print("\n--- 2. Prediction Test Across All 7 Disaster Categories ---")
    test_cases = [
        (
            "Flood",
            "Continuous torrential downpour has overflowed riverbanks and submerged residential lanes in knee deep water."
        ),
        (
            "Earthquake",
            "Violent seismic tremor felt across the city causing severe structural shaking and walls to crack."
        ),
        (
            "Cyclone",
            "Severe cyclonic gale force winds gusting above 140 km/h tearing down electric poles and blowing off metal roof sheets."
        ),
        (
            "Wildfire",
            "Uncontained forest fire spreading rapidly through dry timber and scrubland toward residential boundary fences."
        ),
        (
            "Landslide",
            "Heavy monsoon rain triggered a massive mudslide and boulder fall blocking the mountain highway pass."
        ),
        (
            "Industrial Accident",
            "Toxic chemical vapor release and boiler rupture reported from the chemical synthesis facility loading dock."
        ),
        (
            "Building Collapse",
            "Aging four-story commercial tenement suffered sudden column failure and structural cave in of rear floors."
        )
    ]

    all_predictions = {}
    for expected_type, sample_text in test_cases:
        res = service.classify(sample_text)
        predicted = res["predicted_disaster_type"]
        conf = res["confidence"]
        all_predictions[expected_type] = res
        print(f"  Input: [{expected_type}] -> Predicted: {predicted:20s} (Confidence: {conf*100:.2f}%)")
        assert predicted == expected_type, f"Mismatch: expected {expected_type}, got {predicted}"
        assert 0.0 <= conf <= 1.0, f"Confidence {conf} out of range [0, 1]!"

    print("All 7 disaster categories correctly identified with valid confidence scores.")

    # -------------------------------------------------------------
    # 3. Input Validation Tests
    # -------------------------------------------------------------
    print("\n--- 3. Input Validation Tests (Empty & Whitespace) ---")
    try:
        service.classify("")
        assert False, "Empty string should have been rejected!"
    except HTTPException as e:
        print(f"  Empty description rejected: HTTP {e.status_code} ({e.detail})")
        assert e.status_code in [400, 422]

    try:
        service.classify("     \n\t   ")
        assert False, "Whitespace-only description should have been rejected!"
    except HTTPException as e:
        print(f"  Whitespace description rejected: HTTP {e.status_code} ({e.detail})")
        assert e.status_code in [400, 422]

    # -------------------------------------------------------------
    # 4. Authentication and Direct Endpoint Test
    # -------------------------------------------------------------
    print("\n--- 4. Endpoint & Authentication Simulation ---")
    from app.ai.schemas.ai_schemas import IncidentClassificationRequest
    from app.ai.routes.ai_routes import classify_incident
    
    # Simulate valid payload
    valid_payload = IncidentClassificationRequest(
        description="Flash flooding has swamped low lying apartment compounds in the river valley."
    )
    
    # Mock current_user object (simulating auth dependency pass)
    class MockUser:
        id = 1
        role = "USER"
        status = "ACTIVE"
        name = "Test Citizen"

    api_resp = classify_incident(payload=valid_payload, current_user=MockUser())
    print("  Direct endpoint response:")
    print(f"    predicted_disaster_type: {api_resp['predicted_disaster_type']}")
    print(f"    confidence:              {api_resp['confidence']}")
    print(f"    model_name:              {api_resp['model_name']}")
    print(f"    is_synthetic_model:      {api_resp['is_synthetic_model']}")
    print(f"    disclaimer:              {api_resp['disclaimer']}")

    assert api_resp["predicted_disaster_type"] == "Flood"
    assert api_resp["is_synthetic_model"] is True

    # -------------------------------------------------------------
    # 5. AI Health Endpoint Status
    # -------------------------------------------------------------
    print("\n--- 5. AI Health Check Verification ---")
    health = ai_health()
    print(f"  Module Status:      {health['status']}")
    print(f"  Phase:              {health['phase']}")
    print(f"  Classifier Status:  {health['models']['incident_classifier']['status']}")
    print(f"  Classifier Loaded:  {health['models']['incident_classifier']['loaded']}")
    print(f"  Severity Status:    {health['models']['severity_predictor']['status']} (loaded: {health['models']['severity_predictor']['loaded']})")
    print(f"  Risk Status:        {health['models']['risk_predictor']['status']} (loaded: {health['models']['risk_predictor']['loaded']})")

    assert health["models"]["incident_classifier"]["loaded"] is True
    assert health["models"]["severity_predictor"]["loaded"] is True
    assert health["models"]["risk_predictor"]["loaded"] is True
    assert health["model_training_completed"] is True
    # -------------------------------------------------------------
    # 6. Existing Core Endpoints Verification
    # -------------------------------------------------------------
    print("\n--- 6. Existing Backend Health Checks ---")
    core_health = main.health_check()
    print(f"  GET /health:    {core_health['status']}")
    assert core_health["status"] == "healthy"

    db_health = main.database_health()
    print(f"  GET /db-health: {db_health['status']} (DB: {db_health['database']})")
    assert db_health["status"] == "connected"

    print("\n" + "=" * 70)
    print("ALL MODULE 8.3 TESTS PASSED SUCCESSFULLY!")
    print("=" * 70)

except Exception as e:
    print(f"\nTEST SUITE FAILED with error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
