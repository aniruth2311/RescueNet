
from typing import Any, Dict, List

from app.ai.services.knowledge_retrieval_service import (
    KnowledgeRetrievalService
)
from app.ai.services.chatbot_safety_service import (
    ChatbotSafetyService
)


class ChatbotService:
    """Local knowledge-based RescueNet chatbot."""

    _instance = None

    def __init__(self):
        self.knowledge_service = KnowledgeRetrievalService.get_instance()
        self.safety_service = ChatbotSafetyService()
        self.version = "1.0.0"

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    @staticmethod
    def _format_section(heading: str, items: List[str]) -> str:
        if not items:
            return ""

        lines = [heading]
        for item in items:
            lines.append(f"- {item}")

        return "\n".join(lines)

    def _build_knowledge_answer(self, question: str) -> Dict[str, Any]:
        results = self.knowledge_service.search(question, top_k=3)
        normalized_question = question.lower()

        # Match an explicitly mentioned disaster name first.
        all_disasters = self.knowledge_service.get_all_disasters()
        explicit_match = None

        for disaster in all_disasters:
            disaster_name = disaster["name"].lower()

            if disaster_name in normalized_question:
                explicit_match = disaster
                break

        if explicit_match is not None:
            best_result = dict(explicit_match)
            best_result["relevance_score"] = 1.0
        elif results:
            best_result = results[0]
        else:
            best_result = None

        if best_result is None:
            return {
                "answer": (
                    "I could not find sufficiently relevant information "
                    "in the RescueNet disaster knowledge base. "
                    "Please mention a specific disaster, preparedness, "
                    "safety or recovery."
                ),
                "sources": [],
                "knowledge_found": False
            }

        if best_result.get("relevance_score", 0) < 0.35:
            return {
                "answer": (
                    "I could not confidently match your question "
                    "to the available disaster guidance. "
                    "Please mention the disaster type or rephrase "
                    "your question."
                ),
                "sources": [],
                "knowledge_found": False
            }

        answer_sections = [
            best_result["name"],
            best_result["description"]
        ]

        preparedness_terms = [
            "prepare", "preparedness", "before", "emergency kit"
        ]

        safety_terms = [
            "during", "safety", "safe", "what should i do",
            "protect", "avoid"
        ]

        recovery_terms = [
            "recovery", "after", "recover", "cleanup"
        ]

        selected_sections = []

        if any(term in normalized_question for term in preparedness_terms):
            selected_sections.append(
                self._format_section(
                    "Preparedness",
                    best_result["preparedness"]
                )
            )

        if any(term in normalized_question for term in safety_terms):
            selected_sections.append(
                self._format_section(
                    "Safety During the Disaster",
                    best_result["safety_during_disaster"]
                )
            )

        if any(term in normalized_question for term in recovery_terms):
            selected_sections.append(
                self._format_section(
                    "Recovery",
                    best_result["recovery"]
                )
            )

        if not selected_sections:
            selected_sections = [
                self._format_section(
                    "Preparedness",
                    best_result["preparedness"]
                ),
                self._format_section(
                    "Safety During the Disaster",
                    best_result["safety_during_disaster"]
                ),
                self._format_section(
                    "Recovery",
                    best_result["recovery"]
                )
            ]

        answer_sections.extend(
            section for section in selected_sections if section
        )

        return {
            "answer": "\n\n".join(answer_sections),
            "sources": [
                {
                    "id": best_result["id"],
                    "name": best_result["name"],
                    "relevance_score": best_result["relevance_score"]
                }
            ],
            "knowledge_found": True
        }

    def chat(self, message: str) -> Dict[str, Any]:
        if not isinstance(message, str) or not message.strip():
            raise ValueError("Chat message cannot be empty.")

        cleaned_message = message.strip()

        if len(cleaned_message) > 2000:
            raise ValueError(
                "Chat message cannot exceed 2000 characters."
            )

        safety_result = self.safety_service.analyze_message(
            cleaned_message
        )

        knowledge_result = self._build_knowledge_answer(
            cleaned_message
        )

        answer = knowledge_result["answer"]

        if safety_result["warnings"]:
            answer += "\n\nIMPORTANT SAFETY NOTICES\n"

            for warning in safety_result["warnings"]:
                answer += f"- {warning}\n"

        answer += (
            "\n\nRescueNet provides general educational guidance only. "
            "It does not provide live emergency information, medical "
            "diagnosis or verified rescue instructions. Follow official "
            "emergency-service guidance."
        )

        return {
            "success": True,
            "message": cleaned_message,
            "answer": answer,
            "sources": knowledge_result["sources"],
            "knowledge_found": knowledge_result["knowledge_found"],
            "safety": safety_result,
            "human_review_required": (
                safety_result["human_review_required"]
                or not knowledge_result["knowledge_found"]
            ),
            "chatbot_version": self.version
        }
