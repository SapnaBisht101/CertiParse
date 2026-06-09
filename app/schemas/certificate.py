from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class CertificateData(BaseModel):
    certificate_id: str | None = Field(default=None, alias="certificateId")
    organization_name: str | None = Field(default=None, alias="organizationName")
    certificate_title: str | None = Field(default=None, alias="certificateTitle")
    recipient_name: str | None = Field(default=None, alias="recipientName")
    course_name: str | None = Field(default=None, alias="courseName")
    achievement_description: str | None = Field(default=None, alias="achievementDescription")
    completion_date: str | None = Field(default=None, alias="completionDate")
    issuer_name: str | None = Field(default=None, alias="issuerName")
    issuer_designation: str | None = Field(default=None, alias="issuerDesignation")
    verification_url: str | None = Field(default=None, alias="verificationUrl")

    model_config = ConfigDict(populate_by_name=True)


class CertificateExtractResponse(BaseModel):
    success: bool
    data: CertificateData


class DynamicExtractResponse(BaseModel):
    success: bool
    data: dict[str, Any]


class OcrResponse(BaseModel):
    text: str


class ExtractionHistoryItem(BaseModel):
    id: int
    filename: str
    uploaded_at: datetime
    ocr_text: str
    extracted_json: dict[str, Any]
    model_used: str

    model_config = ConfigDict(from_attributes=True)

