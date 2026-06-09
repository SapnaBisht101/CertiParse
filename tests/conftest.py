from collections.abc import AsyncGenerator, Generator
from pathlib import Path

import pytest
from fastapi import UploadFile
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.api.routes.certificate import get_extraction_service
from app.db.database import Base, get_db
from app.main import app


class FakeExtractionService:
    async def extract_ocr(self, upload: UploadFile) -> str:
        return f"OCR text from {upload.filename}"

    async def extract_certificate(self, upload: UploadFile) -> dict:
        return {
            "certificateId": "CERT-123",
            "organizationName": "Example Org",
            "certificateTitle": "Certificate of Completion",
            "recipientName": "Jane Doe",
            "courseName": "Python",
            "achievementDescription": None,
            "completionDate": "2026-01-15",
            "issuerName": "John Smith",
            "issuerDesignation": "Director",
            "verificationUrl": None,
        }

    async def extract_schema(self, upload: UploadFile, schema_json: str) -> dict:
        return {"name": "Jane Doe", "college": "Example College", "cgpa": "9.1"}


@pytest.fixture()
def sample_png() -> tuple[str, bytes, str]:
    return ("certificate.png", b"\x89PNG\r\n\x1a\nfake", "image/png")


@pytest.fixture()
def sample_jpg() -> tuple[str, bytes, str]:
    return ("certificate.jpg", b"\xff\xd8\xff\xe0fake", "image/jpeg")


@pytest.fixture()
def sample_internship_pdf() -> tuple[str, bytes, str]:
    return ("internship.pdf", b"%PDF-1.4\nfake internship certificate\n%%EOF", "application/pdf")


@pytest.fixture()
def sample_college_pdf() -> tuple[str, bytes, str]:
    return ("college-certificate.pdf", b"%PDF-1.4\nfake college certificate\n%%EOF", "application/pdf")


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    app.dependency_overrides[get_extraction_service] = lambda: FakeExtractionService()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def db_client(tmp_path: Path) -> Generator[TestClient, None, None]:
    database_url = f"sqlite:///{tmp_path / 'test.db'}"
    engine = create_engine(database_url, connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
