"""
Comprehensive Verification Test Suite for Phase 8, Module 8.5:
Disaster Risk Prediction Model and API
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
    from app.ai.services.risk_predictor_service import RiskPredictorService
    from app.ai.services.severity_predictor_service import SeverityPredictorService
    from app.ai.services.incident_classifier_service import IncidentClassifierService
    from app.ai.schemas.ai_schemas import (
        RiskPredictionRequest,
        IncidentClassificationRequest,
        SeverityPredictionRequest
    )
    from app.ai.routes.ai_routes import predict_risk, ai_health, classify_incident, predict_severity
    from fastapi.exceptions import HTTPException
    from pydantic import ValidationError

    print("=" * 70)
    print("RESCUENET PHASE 8 - MODULE 8.5 VERIFICATION TEST SUITE")
    print("=" * 70)

    # -------------------------------------------------------------
    # 1. Risk Model Artifact & Metadata Verification
    # -------------------------------------------------------------
    print("\n--- 1. Risk Model Artifact & Metadata Verification ---")
    risk_service = RiskPredictorService.get_instance()
    is_ready = risk_service.is_available()
    print(f"RiskPredictorService ready: {is_ready}")
    assert is_ready is True, "Risk model artifact failed to load!"

    meta = risk_service.get_metadata()
    assert meta is not None, "Risk model metadata not found!"
    print(f"Model Name:        {meta.get('model_name')}")
    print(f"Algorithm:         {meta.get('algorithm')}")
    print(f"Accuracy:          {meta.get('metrics', {}).get('accuracy'):.4f}")
    print(f"Supported Classes: {meta.get('supported_risk_classes')}")
    print(f"Input Features:    {meta.get('input_features')}")

    # -------------------------------------------------------------
    # 2. Risk Predictions Across Scenarios
    # -------------------------------------------------------------
    print("\n--- 2. Risk Predictions for Diverse Scenarios ---")
    test_scenarios = [
        {
            "name": "Low Risk Flood Scenario",
            "payload": {
                "disaster_type": "Flood",
                "rainfall_mm": 15.0,
                "water_level_m": 0.2,
                "wind_speed_kmh": 10.0,
                "earthquake_magnitude": 0.0,
                "population_density": 1200,
                "vulnerability_index": 0.15,
                "historical_frequency": 1
            }
        },
        {
            "name": "Moderate Risk Flood Scenario",
            "payload": {
                "disaster_type": "Flood",
                "rainfall_mm": 120.0,
                "water_level_m": 1.8,
                "wind_speed_kmh": 25.0,
                "earthquake_magnitude": 0.0,
                "population_density": 8500,
                "vulnerability_index": 0.50,
                "historical_frequency": 3
            }
        },
        {
            "name": "High Risk Cyclone Scenario",
            "payload": {
                "disaster_type": "Cyclone",
                "rainfall_mm": 220.0,
                "water_level_m": 2.5,
                "wind_speed_kmh": 145.0,
                "earthquake_magnitude": 0.0,
                "population_density": 18000,
                "vulnerability_index": 0.75,
                "historical_frequency": 5
            }
        },
        {
            "name": "Critical Risk Earthquake Scenario",
            "payload": {
                "disaster_type": "Earthquake",
                "rainfall_mm": 0.0,
                "water_level_m": 0.0,
                "wind_speed_kmh": 10.0,
                "earthquake_magnitude": 7.8,
                "population_density": 32000,
                "vulnerability_index": 0.95,
                "historical_frequency": 6
            }
        }
    ]

    predicted_classes_seen = set()
    for scn in test_scenarios:
        res = risk_service.predict_risk(scn["payload"])
        predicted = res["predicted_risk_level"]
        conf = res["confidence"]
        probs = res["all_probabilities"]
        predicted_classes_seen.add(predicted)

        print(f"  Scenario: {scn['name']}")
        print(f"    Predicted Risk: {predicted:10s} (Confidence: {conf*100:.2f}%)")
        print(f"    Probabilities:  {probs}")

        assert predicted in ["LOW", "MEDIUM", "HIGH", "CRITICAL"], f"Invalid risk level: {predicted}"
        assert 0.0 <= conf <= 1.0, f"Confidence {conf} out of range!"
        assert abs(sum(probs.values()) - 1.0) < 0.01, "Probabilities do not sum to ~1.0!"

    print(f"Observed risk classes across scenarios: {predicted_classes_seen}")

    # -------------------------------------------------------------
    # 3. Input Validation Tests
    # -------------------------------------------------------------
    print("\n--- 3. Input Validation Tests ---")
    
    # 3a. Invalid disaster type
    try:
        RiskPredictionRequest(
            disaster_type="TsunamiWave",
            rainfall_mm=10.0
        )
        assert False, "Unsupported disaster type should have been rejected!"
    except ValidationError as e:
        print(f"  Unsupported disaster type rejected correctly: {e.errors()[0]['msg']}")

    # 3b. Negative rainfall
    try:
        RiskPredictionRequest(
            disaster_type="Flood",
            rainfall_mm=-50.0
        )
        assert False, "Negative rainfall should have been rejected!"
    except ValidationError as e:
        print(f"  Negative rainfall rejected correctly: {e.errors()[0]['msg']}")

    # 3c. Vulnerability index > 1.0
    try:
        RiskPredictionRequest(
            disaster_type="Flood",
            vulnerability_index=1.85
        )
        assert False, "Vulnerability index > 1.0 should have been rejected!"
    except ValidationError as e:
        print(f"  Vulnerability index > 1.0 rejected correctly: {e.errors()[0]['msg']}")

    # -------------------------------------------------------------
    # 4. Direct Endpoint Simulation
    # -------------------------------------------------------------
    print("\n--- 4. Endpoint Response Schema Verification ---")
    valid_payload = RiskPredictionRequest(
        disaster_type="Flood",
        rainfall_mm=210.0,
        water_level_m=3.2,
        wind_speed_kmh=45.0,
        earthquake_magnitude=0.0,
        population_density=14500,
        vulnerability_index=0.82,
        historical_frequency=4
    )

    class MockUser:
        id = 1
        role = "USER"
        status = "ACTIVE"
        name = "Test Citizen"

    api_resp = predict_risk(payload=valid_payload, current_user=MockUser())
    print("  Direct endpoint response:")
    print(f"    predicted_risk_level: {api_resp['predicted_risk_level']}")
    print(f"    confidence:           {api_resp['confidence']}")
    print(f"    model_name:           {api_resp['model_name']}")
    print(f"    is_synthetic_model:   {api_resp['is_synthetic_model']}")
    print(f"    disclaimer:           {api_resp['disclaimer']}")
    print(f"    all_probabilities:    {api_resp['all_probabilities']}")

    assert api_resp["predicted_risk_level"] in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    assert api_resp["is_synthetic_model"] is True

    # -------------------------------------------------------------
    # 5. AI Health Check Verification (All 3 Models Ready)
    # -------------------------------------------------------------
    print("\n--- 5. AI Health Check Verification ---")
    health = ai_health()
    print(f"  Module Status:      {health['status']}")
    print(f"  Phase:              {health['phase']}")
    print(f"  Classifier Status:  {health['models']['incident_classifier']['status']} (loaded: {health['models']['incident_classifier']['loaded']})")
    print(f"  Severity Status:    {health['models']['severity_predictor']['status']} (loaded: {health['models']['severity_predictor']['loaded']})")
    print(f"  Risk Status:        {health['models']['risk_predictor']['status']} (loaded: {health['models']['risk_predictor']['loaded']})")
    print(f"  Training Completed: {health['model_training_completed']}")
    print(f"  Status Message:     {health['training_status_message']}")

    assert health["models"]["incident_classifier"]["loaded"] is True
    assert health["models"]["severity_predictor"]["loaded"] is True
    assert health["models"]["risk_predictor"]["loaded"] is True
    assert health["model_training_completed"] is True

    # -------------------------------------------------------------
    # 6. Regression Check on Classifier and Severity Models
    # -------------------------------------------------------------
    print("\n--- 6. Regression Check on Previous Models ---")
    clf_res = classify_incident(
        payload=IncidentClassificationRequest(description="Massive seismic jolt caused buildings to shake violently."),
        current_user=MockUser()
    )
    print(f"  Classifier check: {clf_res['predicted_disaster_type']} (Confidence: {clf_res['confidence']*100:.2f}%)")
    assert clf_res["predicted_disaster_type"] == "Earthquake"

    sev_res = predict_severity(
        payload=SeverityPredictionRequest(description="Catastrophic building collapse with 40 people trapped under rubble."),
        current_user=MockUser()
    )
    print(f"  Severity check:   {sev_res['predicted_severity']} (Confidence: {sev_res['confidence']*100:.2f}%)")
    assert sev_res["predicted_severity"] in ["HIGH", "CRITICAL"]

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
    print("ALL MODULE 8.5 TESTS PASSED SUCCESSFULLY!")
    print("=" * 70)

except Exception as e:
    print(f"\nTEST SUITE FAILED with error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
