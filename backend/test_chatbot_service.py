
"""
RescueNet Phase 8.7 - Chatbot Service Tests
Tests knowledge retrieval, safety detection, and input validation.
No database writes or external API calls.
"""

import sys

sys.path.insert(0, r"C:\RescueNet\backend")
sys.path.insert(
    0,
    r"C:\Users\Lenovo\AppData\Local\Python\pythoncore-3.14-64\Lib\site-packages"
)
sys.path.insert(
    0,
    r"C:\RescueNet\backend\venv\Lib\site-packages"
)

from app.ai.services.chatbot_service import ChatbotService
from app.ai.services.chatbot_safety_service import ChatbotSafetyService


def run_tests():
    chatbot = ChatbotService.get_instance()
    safety = ChatbotSafetyService()

    print("=" * 65)
    print("RESCUENET CHATBOT SERVICE TESTS")
    print("=" * 65)

    # 1. Test all seven disaster categories
    disaster_names = [
        "Flood",
        "Earthquake",
        "Cyclone",
        "Landslide",
        "Wildfire",
        "Building Collapse",
        "Industrial Accident"
    ]

    for name in disaster_names:
        result = chatbot.chat(f"What should I know about {name}?")

        assert result["success"] is True
        assert result["knowledge_found"] is True
        assert len(result["sources"]) > 0
        assert result["sources"][0]["name"].lower() == name.lower()

        print(f"PASS: Knowledge retrieval - {name}")

    # 2. Test preparedness guidance
    result = chatbot.chat("How should I prepare for a flood?")

    assert result["knowledge_found"] is True
    assert "Preparedness" in result["answer"]

    print("PASS: Preparedness guidance")

    # 3. Test safety guidance
    result = chatbot.chat("What should I do during an earthquake?")

    assert result["knowledge_found"] is True
    assert "Safety During the Disaster" in result["answer"]

    print("PASS: Disaster safety guidance")

    # 4. Test recovery guidance
    result = chatbot.chat("How can people recover after a cyclone?")

    assert result["knowledge_found"] is True
    assert "Recovery" in result["answer"]

    print("PASS: Disaster recovery guidance")

    # 5. Test emergency detection
    result = chatbot.chat(
        "Someone is trapped in a flood and needs help immediately"
    )

    assert result["safety"]["emergency_detected"] is True
    assert result["human_review_required"] is True
    assert len(result["safety"]["warnings"]) > 0

    print("PASS: Emergency detection")

    # 6. Test medical emergency detection
    result = chatbot.chat("A person is unconscious after an earthquake")

    assert result["safety"]["medical_emergency_detected"] is True
    assert result["human_review_required"] is True

    print("PASS: Medical emergency detection")

    # 7. Test dangerous action detection
    result = chatbot.chat("Should I drive through floodwater?")

    assert result["safety"]["dangerous_action_detected"] is True
    assert result["human_review_required"] is True

    print("PASS: Dangerous action detection")

    # 8. Test unrelated question
    result = chatbot.chat(
        "Explain quantum computing and cryptocurrency"
    )

    assert result["success"] is True
    assert result["knowledge_found"] is False
    assert result["human_review_required"] is True

    print("PASS: Unmatched question handling")

    # 9. Test empty input
    try:
        chatbot.chat("   ")
        raise AssertionError("Empty message was not rejected")
    except ValueError:
        print("PASS: Empty message validation")

    # 10. Test message length limit
    try:
        chatbot.chat("A" * 2001)
        raise AssertionError("Oversized message was not rejected")
    except ValueError:
        print("PASS: Maximum message length validation")

    # 11. Test response structure
    result = chatbot.chat("Tell me about floods")

    required_fields = [
        "success",
        "message",
        "answer",
        "sources",
        "knowledge_found",
        "safety",
        "human_review_required",
        "chatbot_version"
    ]

    for field in required_fields:
        assert field in result, f"Missing response field: {field}"

    print("PASS: Chatbot response structure")

    print("\n" + "=" * 65)
    print("ALL CHATBOT SERVICE TESTS PASSED!")
    print("=" * 65)


if __name__ == "__main__":
    run_tests()
