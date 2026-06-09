from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.models import CertificateExtraction


class ExtractionRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, *, filename: str, ocr_text: str, extracted_json: dict, model_used: str) -> CertificateExtraction:
        extraction = CertificateExtraction(
            filename=filename,
            ocr_text=ocr_text,
            extracted_json=extracted_json,
            model_used=model_used,
        )
        try:
            self.db.add(extraction)
            self.db.commit()
            self.db.refresh(extraction)
        except SQLAlchemyError:
            self.db.rollback()
            raise
        return extraction

    def list(self) -> Sequence[CertificateExtraction]:
        statement = select(CertificateExtraction).order_by(CertificateExtraction.uploaded_at.desc())
        return self.db.scalars(statement).all()

    def get(self, extraction_id: int) -> CertificateExtraction | None:
        return self.db.get(CertificateExtraction, extraction_id)

