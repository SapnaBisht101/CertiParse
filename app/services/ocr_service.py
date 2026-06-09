from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeoutError
from io import BytesIO

import pytesseract
from PIL import Image, UnidentifiedImageError

from app.core.config import get_settings
from app.services.exceptions import OCRFailureError
from app.services.pdf_service import PDFService


class OCRService:
    def __init__(self, pdf_service: PDFService | None = None):
        self.settings = get_settings()
        self.pdf_service = pdf_service or PDFService()

    def extract_text_from_image(self, file_bytes: bytes) -> str:
        def run_ocr() -> str:
            try:
                with Image.open(BytesIO(file_bytes)) as image:
                    return pytesseract.image_to_string(image).strip()
            except (UnidentifiedImageError, OSError, pytesseract.TesseractError) as exc:
                raise OCRFailureError() from exc

        return self._with_timeout(run_ocr, self.settings.ocr_timeout_seconds)

    def extract_text_from_pdf(self, file_bytes: bytes) -> str:
        direct_text = self.pdf_service.extract_text_direct(file_bytes)
        if direct_text:
            return direct_text

        images = self.pdf_service.convert_pdf_to_images(file_bytes)

        def run_ocr() -> str:
            try:
                return "\n".join(pytesseract.image_to_string(image).strip() for image in images).strip()
            except pytesseract.TesseractError as exc:
                raise OCRFailureError() from exc

        return self._with_timeout(run_ocr, self.settings.ocr_timeout_seconds)

    @staticmethod
    def _with_timeout(fn, timeout_seconds: int) -> str:
        with ThreadPoolExecutor(max_workers=1) as executor:
            future = executor.submit(fn)
            try:
                return future.result(timeout=timeout_seconds)
            except FutureTimeoutError as exc:
                future.cancel()
                raise OCRFailureError() from exc

