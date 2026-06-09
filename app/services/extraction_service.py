import json
from pathlib import Path
from typing import Any

from fastapi import UploadFile

from app.core.config import get_settings
from app.repositories.extraction_repository import ExtractionRepository
from app.services.exceptions import EmptyFileError, FileTooLargeError, UnsupportedFileTypeError
from app.services.ocr_service import OCRService
from app.services.ollama_service import OllamaService


SUPPORTED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg"}


class ExtractionService:
    def __init__(
        self,
        repository: ExtractionRepository,
        ocr_service: OCRService | None = None,
        ollama_service: OllamaService | None = None,
    ):
        self.settings = get_settings()
        self.repository = repository
        self.ocr_service = ocr_service or OCRService()
        self.ollama_service = ollama_service or OllamaService()

    async def extract_ocr(self, upload: UploadFile) -> str:
        filename = upload.filename or ""
        file_bytes = await self._read_validated_upload(upload, filename)
        return self._extract_text(filename, file_bytes)

    async def extract_certificate(self, upload: UploadFile) -> dict[str, Any]:
        filename = upload.filename or ""
        file_bytes = await self._read_validated_upload(upload, filename)
        ocr_text = self._extract_text(filename, file_bytes)
        extracted_json = self.ollama_service.extract_certificate_json(ocr_text)
        self.repository.create(
            filename=filename,
            ocr_text=ocr_text,
            extracted_json=extracted_json,
            model_used=self.ollama_service.model,
        )
        return extracted_json

    async def extract_schema(self, upload: UploadFile, schema_json: str) -> dict[str, Any]:
        schema = self._parse_schema(schema_json)
        filename = upload.filename or ""
        file_bytes = await self._read_validated_upload(upload, filename)
        ocr_text = self._extract_text(filename, file_bytes)
        extracted_json = self.ollama_service.extract_dynamic_json(ocr_text, schema)
        self.repository.create(
            filename=filename,
            ocr_text=ocr_text,
            extracted_json=extracted_json,
            model_used=self.ollama_service.model,
        )
        return extracted_json

    async def _read_validated_upload(self, upload: UploadFile, filename: str) -> bytes:
        extension = Path(filename).suffix.lower()
        if extension not in SUPPORTED_EXTENSIONS:
            raise UnsupportedFileTypeError()

        file_bytes = await upload.read()
        if not file_bytes:
            raise EmptyFileError()
        if len(file_bytes) > self.settings.max_upload_size_bytes:
            raise FileTooLargeError()
        return file_bytes

    def _extract_text(self, filename: str, file_bytes: bytes) -> str:
        extension = Path(filename).suffix.lower()
        if extension == ".pdf":
            return self.ocr_service.extract_text_from_pdf(file_bytes)
        if extension in IMAGE_EXTENSIONS:
            return self.ocr_service.extract_text_from_image(file_bytes)
        raise UnsupportedFileTypeError()

    @staticmethod
    def _parse_schema(schema_json: str) -> dict[str, Any]:
        try:
            parsed = json.loads(schema_json)
        except json.JSONDecodeError as exc:
            raise ValueError("schema must be valid JSON") from exc
        if not isinstance(parsed, dict) or not parsed:
            raise ValueError("schema must be a non-empty JSON object")
        return parsed
