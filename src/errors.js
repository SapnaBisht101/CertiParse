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

export class GeminiConfigurationError extends CertExtractError {
  constructor() {
    super(500, "Gemini API is not configured. Set GEMINI_API_KEY on the server.");
  }
}

export class GeminiUnavailableError extends CertExtractError {
  constructor() {
    super(503, "Gemini API is unavailable. Please try again later.");
  }
}

export class GeminiAuthenticationError extends CertExtractError {
  constructor() {
    super(502, "Gemini rejected the configured API key.");
  }
}

export class GeminiProjectAccessError extends CertExtractError {
  constructor() {
    super(403, "Gemini denied access to the Google Cloud project associated with this API key.");
  }
}

export class GeminiRateLimitError extends CertExtractError {
  constructor() {
    super(429, "Gemini API quota or rate limit exceeded. Please try again later.");
  }
}

export class InvalidModelResponseError extends CertExtractError {
  constructor() {
    super(502, "Gemini returned an invalid JSON response.");
  }
}
