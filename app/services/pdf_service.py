import fitz
from pdf2image import convert_from_bytes
from PIL.Image import Image

from app.services.exceptions import CorruptedPDFError


class PDFService:
    def extract_text_direct(self, file_bytes: bytes) -> str:
        try:
            with fitz.open(stream=file_bytes, filetype="pdf") as document:
                return "\n".join(page.get_text("text") for page in document).strip()
        except Exception as exc:
            raise CorruptedPDFError() from exc

    def convert_pdf_to_images(self, file_bytes: bytes) -> list[Image]:
        try:
            return convert_from_bytes(file_bytes)
        except Exception as exc:
            raise CorruptedPDFError() from exc

