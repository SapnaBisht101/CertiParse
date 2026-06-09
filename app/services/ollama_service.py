import json
from typing import Any

import requests

from app.core.config import get_settings
from app.services.exceptions import InvalidModelResponseError, OllamaUnavailableError


CERTIFICATE_SCHEMA = {
    "certificateId": "",
    "organizationName": "",
    "certificateTitle": "",
    "recipientName": "",
    "courseName": "",
    "achievementDescription": "",
    "completionDate": "",
    "issuerName": "",
    "issuerDesignation": "",
    "verificationUrl": "",
}


class OllamaService:
    def __init__(self):
        self.settings = get_settings()
        self.host = self.settings.ollama_host.rstrip("/")
        self.model = self.settings.ollama_model

    def extract_certificate_json(self, text: str) -> dict[str, Any]:
        prompt = f"""You are an information extraction engine.

Extract all certificate information.

Return ONLY valid JSON.

Do not explain.

Do not write markdown.

If information is unavailable return null.

JSON Schema:

{json.dumps(CERTIFICATE_SCHEMA, indent=2)}

Certificate Text:

{text}"""
        data = self._generate(prompt)
        return self._coerce_schema(data, CERTIFICATE_SCHEMA)

    def extract_dynamic_json(self, text: str, schema: dict[str, Any]) -> dict[str, Any]:
        prompt = f"""You are an information extraction engine.

Extract information from the provided document text according to the requested JSON schema.

Return ONLY valid JSON.

Do not explain.

Do not write markdown.

If information is unavailable return null.

JSON Schema:

{json.dumps(schema, indent=2)}

Document Text:

{text}"""
        data = self._generate(prompt)
        return {key: data.get(key) for key in schema}

    def _generate(self, prompt: str) -> dict[str, Any]:
        try:
            response = requests.post(
                f"{self.host}/api/generate",
                json={"model": self.model, "prompt": prompt, "stream": False, "format": "json"},
                timeout=self.settings.llm_timeout_seconds,
            )
            response.raise_for_status()
        except requests.RequestException as exc:
            raise OllamaUnavailableError() from exc

        try:
            body = response.json()
            model_text = body.get("response", "")
            parsed = json.loads(model_text)
        except (ValueError, TypeError) as exc:
            raise InvalidModelResponseError() from exc

        if not isinstance(parsed, dict):
            raise InvalidModelResponseError()
        return parsed

    @staticmethod
    def _coerce_schema(data: dict[str, Any], schema: dict[str, Any]) -> dict[str, Any]:
        return {key: data.get(key) for key in schema}

