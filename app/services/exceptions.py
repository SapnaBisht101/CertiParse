class CertExtractError(Exception):
    status_code = 500
    detail = "Internal server error"


class UnsupportedFileTypeError(CertExtractError):
    status_code = 415
    detail = "Unsupported file type. Supported formats: PDF, PNG, JPG, JPEG."


class EmptyFileError(CertExtractError):
    status_code = 400
    detail = "Uploaded file is empty."


class FileTooLargeError(CertExtractError):
    status_code = 413
    detail = "Uploaded file exceeds the configured size limit."


class CorruptedPDFError(CertExtractError):
    status_code = 422
    detail = "Unable to process PDF. The file may be corrupted."


class OCRFailureError(CertExtractError):
    status_code = 422
    detail = "OCR extraction failed."


class OllamaUnavailableError(CertExtractError):
    status_code = 503
    detail = "Ollama service is unavailable."


class InvalidModelResponseError(CertExtractError):
    status_code = 502
    detail = "Ollama returned an invalid JSON response."
