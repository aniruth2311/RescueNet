"""
Live HTTP Test for /ai/predict-risk and Full 3-Model AI Endpoints
"""
import urllib.request
import urllib.error
import json
import subprocess
import time
import os
from pathlib import Path

BACKEND_DIR = Path(r"C:\RescueNet\backend")
os.chdir(str(BACKEND_DIR))

from app.security import create_access_token

proc = subprocess.Popen(
    [r".\venv\Scripts\uvicorn.exe", "main:app", "--host", "127.0.0.1", "--port", "8009", "--log-level", "warning"],
    cwd=str(BACKEND_DIR)
)

try:
    time.sleep(2)

    # 1. Unauthenticated request to POST /ai/predict-risk (Expect 401)
    req_no_auth = urllib.request.Request(
        "http://127.0.0.1:8009/ai/predict-risk",
        data=json.dumps({"disaster_type": "Flood", "rainfall_mm": 50.0}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    try:
        urllib.request.urlopen(req_no_auth)
        assert False, "Expected 401 Unauthorized!"
    except urllib.error.HTTPError as e:
        print(f"Test 1: Unauthenticated request rejected with HTTP {e.code} ({e.reason}) - PASSED!")
        assert e.code == 401

    # 2. Authenticated valid request to POST /ai/predict-risk (Expect 200)
    token = create_access_token(user_id=1, role="ADMIN")
    valid_risk_payload = {
        "disaster_type": "Flood",
        "rainfall_mm": 240.0,
        "water_level_m": 3.8,
        "wind_speed_kmh": 45.0,
        "earthquake_magnitude": 0.0,
        "population_density": 18000,
        "vulnerability_index": 0.85,
        "historical_frequency": 5
    }
    req_auth = urllib.request.Request(
        "http://127.0.0.1:8009/ai/predict-risk",
        data=json.dumps(valid_risk_payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        },
        method="POST"
    )
    resp = urllib.request.urlopen(req_auth)
    resp_data = json.loads(resp.read().decode("utf-8"))
    print(f"Test 2: Authenticated request succeeded with HTTP {resp.status} - PASSED!")
    print("Response payload:")
    print(json.dumps(resp_data, indent=2))

    assert "predicted_risk_level" in resp_data
    assert "confidence" in resp_data
    assert resp_data["is_synthetic_model"] is True
    assert "all_probabilities" in resp_data

    # 3. Invalid payload (unsupported disaster_type) (Expect 422)
    req_invalid = urllib.request.Request(
        "http://127.0.0.1:8009/ai/predict-risk",
        data=json.dumps({"disaster_type": "SolarFlare", "rainfall_mm": 10.0}).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        },
        method="POST"
    )
    try:
        urllib.request.urlopen(req_invalid)
        assert False, "Expected 422 Unprocessable Entity!"
    except urllib.error.HTTPError as e:
        print(f"Test 3: Invalid disaster type rejected with HTTP {e.code} - PASSED!")
        assert e.code == 422

    # 4. Regression test: POST /ai/classify-incident
    req_clf = urllib.request.Request(
        "http://127.0.0.1:8009/ai/classify-incident",
        data=json.dumps({"description": "Chemical gas leak and boiler explosion in chemical plant."}).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        },
        method="POST"
    )
    resp_clf = urllib.request.urlopen(req_clf)
    clf_data = json.loads(resp_clf.read().decode("utf-8"))
    print(f"Test 4: /ai/classify-incident regression succeeded with HTTP {resp_clf.status} - PASSED!")
    print(f"  Category: {clf_data['predicted_disaster_type']} (Confidence: {clf_data['confidence']})")
    assert clf_data["predicted_disaster_type"] == "Industrial Accident"

    # 5. Regression test: POST /ai/predict-severity
    req_sev = urllib.request.Request(
        "http://127.0.0.1:8009/ai/predict-severity",
        data=json.dumps({"description": "Small puddle of water noticed on roadside shoulder with no issues."}).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        },
        method="POST"
    )
    resp_sev = urllib.request.urlopen(req_sev)
    sev_data = json.loads(resp_sev.read().decode("utf-8"))
    print(f"Test 5: /ai/predict-severity regression succeeded with HTTP {resp_sev.status} - PASSED!")
    print(f"  Severity: {sev_data['predicted_severity']} (Confidence: {sev_data['confidence']})")
    assert sev_data["predicted_severity"] == "LOW"

    # 6. Test GET /health and GET /db-health
    req_h = urllib.request.urlopen("http://127.0.0.1:8009/health")
    assert req_h.status == 200
    print("Test 6: GET /health status 200 - PASSED!")

    req_dbh = urllib.request.urlopen("http://127.0.0.1:8009/db-health")
    assert req_dbh.status == 200
    print("Test 7: GET /db-health status 200 - PASSED!")

    # 7. Test GET /ai/health over HTTP
    req_ai_h = urllib.request.urlopen("http://127.0.0.1:8009/ai/health")
    ai_h_data = json.loads(req_ai_h.read().decode("utf-8"))
    print(f"Test 8: /ai/health status {req_ai_h.status} - PASSED!")
    print(f"  Classifier: {ai_h_data['models']['incident_classifier']['status']}")
    print(f"  Severity:   {ai_h_data['models']['severity_predictor']['status']}")
    print(f"  Risk:       {ai_h_data['models']['risk_predictor']['status']}")
    print(f"  Training:   {ai_h_data['model_training_completed']}")

    assert ai_h_data["models"]["incident_classifier"]["loaded"] is True
    assert ai_h_data["models"]["severity_predictor"]["loaded"] is True
    assert ai_h_data["models"]["risk_predictor"]["loaded"] is True
    assert ai_h_data["model_training_completed"] is True

    print("\nALL LIVE HTTP RISK TESTS PASSED SUCCESSFULLY!")

finally:
    proc.terminate()
    proc.wait()
    print("Live HTTP uvicorn process terminated cleanly.")
