"""
Verification script for Module 8.1: AI Module Architecture
Tests FastAPI startup, /ai/health, /health, /db-health, and route availability.
"""
import sys
import os
import json

# Ensure backend and site-packages are on path
sys.path.insert(0, r"C:\RescueNet\backend")
sys.path.insert(0, r"C:\Users\Lenovo\AppData\Local\Python\pythoncore-3.14-64\Lib\site-packages")
sys.path.insert(0, r"C:\RescueNet\backend\venv\Lib\site-packages")

try:
    import main
    from app.ai.routes.ai_routes import ai_health
    
    print("=" * 60)
    print("RESCUENET MODULE 8.1 VERIFICATION TEST")
    print("=" * 60)
    
    # 1. Test GET /health direct handler
    health_result = main.health_check()
    print(f"\n1. GET /health handler -> Status: OK")
    print(f"   Response: {health_result}")
    assert health_result["status"] == "healthy", "Health check failed!"
    
    # 2. Test GET /db-health direct handler
    db_health_result = main.database_health()
    print(f"\n2. GET /db-health handler -> Status: OK")
    print(f"   Response: {db_health_result}")
    assert db_health_result["status"] == "connected", "Database health check failed!"
    
    # 3. Test GET /ai/health direct handler
    ai_health_result = ai_health()
    print(f"\n3. GET /ai/health handler -> Status: OK")
    print(f"   Response:\n{json.dumps(ai_health_result, indent=4)}")
    assert ai_health_result["status"] == "online", "AI health check failed!"
    assert ai_health_result["model_training_completed"] is True, "All trained models should be ready!"
    assert ai_health_result["chatbot"]["ready"] is True, "Chatbot knowledge base should be ready!"
    assert ai_health_result["chatbot"]["status"] == "ready", "Chatbot status should be ready!"
    assert ai_health_result["chatbot"]["knowledge_base"]["disaster_categories"] == 7, "Expected 7 disaster categories!"
    assert "libraries" in ai_health_result, "Libraries dictionary missing!"
    assert "models" in ai_health_result, "Models dictionary missing!"
    
    # 4. Test GET /api-info direct handler
    api_info_result = main.api_info()
    print(f"\n4. GET /api-info handler -> Status: OK")
    print(f"   Available endpoints: {api_info_result.get('available_endpoints')}")
    assert "/ai/health" in api_info_result.get("available_endpoints", []), "/ai/health missing from api-info!"
    
    # 5. Extract all routes (handling both direct routes and _IncludedRouter in FastAPI 0.165+)
    all_routes = []
    for r in main.app.routes:
        if hasattr(r, "path"):
            all_routes.append(r.path)
        elif hasattr(r, "original_router"):
            for sub_r in r.original_router.routes:
                all_routes.append(sub_r.path)
                
    ai_routes = [p for p in all_routes if p.startswith("/ai")]
    auth_routes = [p for p in all_routes if p.startswith("/auth")]
    incident_routes = [p for p in all_routes if p.startswith("/incidents")]
    rescue_routes = [p for p in all_routes if p.startswith("/rescue")]
    
    print("\n5. Route Mount Verification:")
    print(f"   Total endpoints mapped: {len(all_routes)}")
    print(f"   AI routes ({len(ai_routes)}): {ai_routes}")
    print(f"   Auth routes: {len(auth_routes)}")
    print(f"   Incident routes: {len(incident_routes)}")
    print(f"   Rescue routes: {len(rescue_routes)}")
    
    assert "/ai/health" in ai_routes, "/ai/health endpoint not registered in FastAPI routes!"
    assert "/ai/chat" in ai_routes, "/ai/chat endpoint not registered in FastAPI routes!"
    assert len(auth_routes) > 0, "Auth routes missing!"
    assert len(incident_routes) > 0, "Incident routes missing!"
    assert len(rescue_routes) > 0, "Rescue routes missing!"
    
    print("\n" + "=" * 60)
    print("ALL AI MODULE ARCHITECTURE AND CHATBOT HEALTH TESTS PASSED!")
    print("=" * 60)

except Exception as e:
    print(f"\nTEST FAILED with error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
