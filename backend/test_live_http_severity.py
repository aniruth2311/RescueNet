"""
Live HTTP Test for /ai/predict-severity and Regression on /ai/classify-incident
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

    # 1. Test POST /ai/predict-severity without Auth Token (Expect 401)
    req_no_auth = urllib.request.Request(
        "http://127.0.0.1:8009/ai/predict-severity",
        data=json.dumps({"description": "Severe flooding with houses caved in"}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    try:
        urllib.request.urlopen(req_no_auth)
        assert False, "Expected 401 Unauthorized!"
    except urllib.error.HTTPError as e:
        print(f"Test 1: Unauthenticated request rejected with HTTP {e.code} ({e.reason}) - PASSED!")
        assert e.code == 401

    # 2. Test POST /ai/predict-severity WITH Valid JWT Token (Expect 200)
    token = create_access_token(user_id=1, role="USER")
    sample_text = "A severe earthquake has damaged several residential buildings and trapped residents."
    req_auth = urllib.request.Request(
        "http://127.0.0.1:8009/ai/predict-severity",
        data=json.dumps({"description": sample_text}).encode("utf-8"),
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

    assert "predicted_severity" in resp_data
    assert "confidence" in resp_data
    assert resp_data["is_synthetic_model"] is True
    assert "all_probabilities" in resp_data

    # 3. Test POST /ai/classify-incident Regression Test
    req_clf = urllib.request.Request(
        "http://127.0.0.1:8009/ai/classify-incident",
        data=json.dumps({"description": sample_text}).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        },
        method="POST"
    )
    resp_clf = urllib.request.urlopen(req_clf)
    clf_data = json.loads(resp_clf.read().decode("utf-8"))
    print(f"Test 3: /ai/classify-incident regression succeeded with HTTP {resp_clf.status} - PASSED!")
    print(f"  Predicted category: {clf_data['predicted_disaster_type']} (Confidence: {clf_data['confidence']})")
    assert clf_data["predicted_disaster_type"] == "Earthquake"

    # 4. Test GET /ai/health over HTTP
    req_health = urllib.request.urlopen("http://127.0.0.1:8009/ai/health")
    health_data = json.loads(req_health.read().decode("utf-8"))
    print(f"Test 4: /ai/health status {req_health.status} - PASSED!")
    print(f"  incident_classifier status: {health_data['models']['incident_classifier']['status']}")
    print(f"  severity_predictor status:  {health_data['models']['severity_predictor']['status']}")
    print(f"  risk_predictor status:      {health_data['models']['risk_predictor']['status']}")
    print(f"  training completed:         {health_data['model_training_completed']}")

    assert health_data['models']['incident_classifier']['loaded'] is True
    assert health_data['models']['severity_predictor']['loaded'] is True
    assert health_data['models']['risk_predictor']['loaded'] is False
    assert health_data['model_training_completed'] is False

    print("\nALL LIVE HTTP SEVERITY TESTS PASSED SUCCESSFULLY!")

finally:
    proc.terminate()
    proc.wait()
    print("Live HTTP uvicorn process terminated cleanly.")
