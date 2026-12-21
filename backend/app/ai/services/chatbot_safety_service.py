
import re
from typing import Any, Dict, List


class ChatbotSafetyService:
    """
    RescueNet chatbot safety and emergency warning service.

    This service detects potentially urgent or dangerous
    questions and attaches appropriate safety notices.

    It does not replace professional emergency assessment.
    """

    EMERGENCY_KEYWORDS = [
        "emergency",
        "urgent",
        "trapped",
        "someone is trapped",
        "people are trapped",
        "cannot escape",
        "can't escape",
        "life threatening",
        "life-threatening",
        "help immediately",
        "people injured",
        "severely injured",
        "bleeding heavily",
        "not breathing"
    ]

    MEDICAL_KEYWORDS = [
        "heart attack",
        "stroke",
        "unconscious",
        "not breathing",
        "severe bleeding",
        "poisoning",
        "medical emergency",
        "serious injury"
    ]

    DANGEROUS_ACTION_KEYWORDS = [
        "enter a burning building",
        "enter flood water",
        "enter floodwater",
        "drive through floodwater",
        "touch fallen power lines",
        "touch unknown chemicals",
        "perform a rescue without training",
        "enter a collapsed building",
        "fight a large wildfire",
        "mix chemicals"
    ]

    def __init__(self):
        self.version = "1.0.0"

    @staticmethod
    def normalize(text: str) -> str:
        text = text.lower()
        text = re.sub(r"\s+", " ", text)
        return text.strip()

    def detect_emergency(self, message: str) -> bool:
        normalized = self.normalize(message)

        return any(
            keyword in normalized
            for keyword in self.EMERGENCY_KEYWORDS
        )

    def detect_medical_emergency(self, message: str) -> bool:
        normalized = self.normalize(message)

        return any(
            keyword in normalized
            for keyword in self.MEDICAL_KEYWORDS
        )

    def detect_dangerous_action(self, message: str) -> bool:
        normalized = self.normalize(message)

        return any(
            keyword in normalized
            for keyword in self.DANGEROUS_ACTION_KEYWORDS
        )

    def analyze_message(self, message: str) -> Dict[str, Any]:

        emergency_detected = self.detect_emergency(message)

        medical_detected = self.detect_medical_emergency(message)

        dangerous_action_detected = self.detect_dangerous_action(
            message
        )

        warnings: List[str] = []

        if emergency_detected:
            warnings.append(
                "If anyone is in immediate danger, contact "
                "appropriate local emergency services immediately. "
                "In India, call 112."
            )

        if medical_detected:
            warnings.append(
                "Seek professional medical assistance immediately. "
                "Do not rely on this chatbot for diagnosis or treatment."
            )

        if dangerous_action_detected:
            warnings.append(
                "The described action may be dangerous. Do not enter "
                "hazardous areas or attempt untrained rescue operations. "
                "Follow official instructions and contact trained responders."
            )

        return {
            "emergency_detected": emergency_detected,
            "medical_emergency_detected": medical_detected,
            "dangerous_action_detected": dangerous_action_detected,
            "warnings": warnings,
            "human_review_required": (
                emergency_detected
                or medical_detected
                or dangerous_action_detected
            ),
            "safety_service_version": self.version
        }
