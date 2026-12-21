
import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional


class KnowledgeRetrievalService:
    """
    Local disaster knowledge retrieval service.

    Loads disaster safety information from a JSON file
    and retrieves relevant information for chatbot questions.
    """

    _instance = None

    def __init__(self):
        self.knowledge_path = (
            Path(__file__).resolve().parents[1]
            / "datasets"
            / "chatbot_knowledge_base.json"
        )

        self.knowledge_base = self._load_knowledge_base()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()

        return cls._instance

    def _load_knowledge_base(self) -> Dict[str, Any]:
        if not self.knowledge_path.exists():
            raise FileNotFoundError(
                "RescueNet chatbot knowledge base was not found."
            )

        with self.knowledge_path.open(
            "r",
            encoding="utf-8"
        ) as file:
            data = json.load(file)

        if not isinstance(data, dict):
            raise ValueError(
                "Knowledge base must contain a JSON object."
            )

        disasters = data.get("disasters")

        if not isinstance(disasters, list):
            raise ValueError(
                "Knowledge base disaster entries are invalid."
            )

        return data

    @staticmethod
    def _normalize(text: str) -> str:
        text = text.lower()
        text = re.sub(r"[^a-z0-9\s]", " ", text)
        return re.sub(r"\s+", " ", text).strip()

    def get_all_disasters(self) -> List[Dict[str, Any]]:
        return self.knowledge_base.get("disasters", [])

    def search(
        self,
        question: str,
        top_k: int = 3
    ) -> List[Dict[str, Any]]:

        normalized_question = self._normalize(question)

        if not normalized_question:
            return []

        question_words = set(normalized_question.split())

        results = []

        for disaster in self.get_all_disasters():

            searchable_text = " ".join([
                str(disaster.get("name", "")),
                str(disaster.get("id", "")),
                str(disaster.get("description", "")),
                " ".join(disaster.get("preparedness", [])),
                " ".join(disaster.get("safety_during_disaster", [])),
                " ".join(disaster.get("recovery", []))
            ])

            normalized_text = self._normalize(searchable_text)
            document_words = set(normalized_text.split())

            matching_words = question_words.intersection(
                document_words
            )

            if not matching_words:
                continue

            score = len(matching_words) / max(
                len(question_words),
                1
            )

            results.append({
                "id": disaster.get("id"),
                "name": disaster.get("name"),
                "description": disaster.get("description"),
                "preparedness": disaster.get("preparedness", []),
                "safety_during_disaster": disaster.get(
                    "safety_during_disaster", []
                ),
                "recovery": disaster.get("recovery", []),
                "relevance_score": round(score, 4)
            })

        results.sort(
            key=lambda item: item["relevance_score"],
            reverse=True
        )

        return results[:max(1, min(top_k, 10))]

    def get_general_guidance(self) -> List[Dict[str, str]]:
        return self.knowledge_base.get(
            "general_emergency_guidance",
            []
        )

    def get_disaster_by_id(
        self,
        disaster_id: str
    ) -> Optional[Dict[str, Any]]:

        normalized_id = disaster_id.strip().upper()

        for disaster in self.get_all_disasters():
            if disaster.get("id") == normalized_id:
                return disaster

        return None

    def get_metadata(self) -> Dict[str, Any]:
        return {
            "knowledge_base_name": self.knowledge_base.get(
                "knowledge_base_name"
            ),
            "version": self.knowledge_base.get("version"),
            "disaster_categories": len(
                self.get_all_disasters()
            ),
            "data_type": self.knowledge_base.get("data_type"),
            "disclaimer": self.knowledge_base.get("disclaimer")
        }
