from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.repositories.extraction_repository import ExtractionRepository
from app.schemas.certificate import (
    CertificateData,
    CertificateExtractResponse,
    DynamicExtractResponse,
    ExtractionHistoryItem,
    OcrResponse,
)
from app.services.exceptions import CertExtractError
from app.services.extraction_service import ExtractionService

router = APIRouter(prefix="/api/v1", tags=["certificates"])


def get_extraction_service(db: Annotated[Session, Depends(get_db)]) -> ExtractionService:
    return ExtractionService(ExtractionRepository(db))


@router.post("/certificate/extract", response_model=CertificateExtractResponse)
async def extract_certificate(
    file: Annotated[UploadFile, File(...)],
    service: Annotated[ExtractionService, Depends(get_extraction_service)],
) -> CertificateExtractResponse:
    try:
        data = await service.extract_certificate(file)
        return CertificateExtractResponse(success=True, data=CertificateData.model_validate(data))
    except CertExtractError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=500, detail="Database failure.") from exc


@router.post("/certificate/ocr", response_model=OcrResponse)
async def extract_ocr(
    file: Annotated[UploadFile, File(...)],
    service: Annotated[ExtractionService, Depends(get_extraction_service)],
) -> OcrResponse:
    try:
        return OcrResponse(text=await service.extract_ocr(file))
    except CertExtractError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc


@router.post("/certificate/extract-schema", response_model=DynamicExtractResponse)
async def extract_schema(
    file: Annotated[UploadFile, File(...)],
    schema: Annotated[str, Form(...)],
    service: Annotated[ExtractionService, Depends(get_extraction_service)],
) -> DynamicExtractResponse:
    try:
        data = await service.extract_schema(file, schema)
        return DynamicExtractResponse(success=True, data=data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except CertExtractError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=500, detail="Database failure.") from exc


@router.get("/extractions", response_model=list[ExtractionHistoryItem])
def list_extractions(db: Annotated[Session, Depends(get_db)]) -> list[ExtractionHistoryItem]:
    try:
        return list(ExtractionRepository(db).list())
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=500, detail="Database failure.") from exc


@router.get("/extractions/{extraction_id}", response_model=ExtractionHistoryItem)
def get_extraction(extraction_id: int, db: Annotated[Session, Depends(get_db)]) -> ExtractionHistoryItem:
    try:
        extraction = ExtractionRepository(db).get(extraction_id)
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=500, detail="Database failure.") from exc
    if extraction is None:
        raise HTTPException(status_code=404, detail="Extraction not found.")
    return extraction

