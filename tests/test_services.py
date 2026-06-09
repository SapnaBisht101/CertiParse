import asyncio
from io import BytesIO

import pytest
from fastapi import UploadFile
from starlette.datastructures import Headers

from app.services.exceptions import EmptyFileError, UnsupportedFileTypeError
from app.services.extraction_service import ExtractionService
from app.services.ollama_service import CERTIFICATE_SCHEMA, OllamaService


class FakeUpload(UploadFile):
    def __init__(self, filename: str, content: bytes):
        super().__init__(file=BytesIO(content), filename=filename, headers=Headers())
        self._content = content

    async def read(self, size: int = -1) -> bytes:
        return self._content


class FakeRepository:
    def __init__(self):
        self.created = []

    def create(self, **kwargs):
        self.created.append(kwargs)


class FakeOCRService:
    def extract_text_from_image(self, file_bytes: bytes) -> str:
        return "image ocr text"

    def extract_text_from_pdf(self, file_bytes: bytes) -> str:
        return "pdf ocr text"


class FakeOllamaService:
    model = "fake-model"

    def extract_certificate_json(self, text: str) -> dict:
        return {key: None for key in CERTIFICATE_SCHEMA}

    def extract_dynamic_json(self, text: str, schema: dict) -> dict:
        return {key: f"value:{key}" for key in schema}


def test_rejects_unsupported_file_type():
    service = ExtractionService(FakeRepository(), FakeOCRService(), FakeOllamaService())

    with pytest.raises(UnsupportedFileTypeError):
        asyncio.run(service.extract_ocr(FakeUpload("notes.txt", b"hello")))


def test_rejects_empty_file():
    service = ExtractionService(FakeRepository(), FakeOCRService(), FakeOllamaService())

    with pytest.raises(EmptyFileError):
        asyncio.run(service.extract_ocr(FakeUpload("certificate.png", b"")))


def test_extract_certificate_persists_result():
    repository = FakeRepository()
    service = ExtractionService(repository, FakeOCRService(), FakeOllamaService())

    result = asyncio.run(service.extract_certificate(FakeUpload("certificate.pdf", b"%PDF fake")))

    assert set(result) == set(CERTIFICATE_SCHEMA)
    assert repository.created[0]["filename"] == "certificate.pdf"
    assert repository.created[0]["ocr_text"] == "pdf ocr text"
    assert repository.created[0]["model_used"] == "fake-model"


def test_ollama_coerces_missing_certificate_fields_to_none():
    coerced = OllamaService._coerce_schema({"certificateId": "ABC"}, CERTIFICATE_SCHEMA)

    assert coerced["certificateId"] == "ABC"
    assert coerced["recipientName"] is None
