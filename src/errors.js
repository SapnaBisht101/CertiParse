export class CertExtractError extends Error {
  constructor(statusCode = 500, detail = "Internal server error.") {
    super(detail);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.detail = detail;
  }
}

export class UnsupportedFileTypeError extends CertExtractError {
  constructor() {
    super(415, "Unsupported file type. Supported formats: PDF, PNG, JPG, JPEG.");
  }
}

export class EmptyFileError extends CertExtractError {
  constructor() {
    super(400, "Uploaded file is empty.");
  }
}

export class FileTooLargeError extends CertExtractError {
  constructor() {
    super(413, "Uploaded file exceeds the configured size limit.");
  }
}

export class CorruptedPdfError extends CertExtractError {
  constructor() {
    super(422, "Unable to process PDF. The file may be corrupted.");
  }
}

export class OcrFailureError extends CertExtractError {
  constructor() {
    super(422, "OCR extraction failed.");
  }
}

export class OllamaUnavailableError extends CertExtractError {
  constructor() {
    super(503, "Ollama service is unavailable.");
  }
}

export class InvalidModelResponseError extends CertExtractError {
  constructor() {
    super(502, "Ollama returned an invalid JSON response.");
  }
}

