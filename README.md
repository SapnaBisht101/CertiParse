# CertExtractAI

Production-ready Node.js microservice that converts certificate PDFs and images into structured JSON with Tesseract OCR and a local Ollama model.

## Features

- Upload PDF, PNG, JPG, or JPEG certificates
- Direct PDF text extraction with `pdf-parse`
- OCR fallback for scanned PDFs via Poppler and Tesseract
- Local Ollama extraction using `llama3.1:8b` by default
- Custom schema extraction
- SQLite extraction history
- Docker Compose support for the Node.js API, Ollama, and SQLite volume

## Requirements

- Node.js 20+
- Tesseract OCR
- Ollama
- Poppler, required for scanned PDF conversion

## Install Tesseract

Mac:

```bash
brew install tesseract poppler
```

Ubuntu:

```bash
sudo apt update
sudo apt install tesseract-ocr poppler-utils
```

## Install Ollama

Install Ollama from https://ollama.com/download.

Pull the default model:

```bash
ollama pull llama3.1:8b
```

## Local Setup

```bash
cp .env.example .env
npm install
npm run dev
```

API:

```text
http://localhost:8000/api/v1/health
```

## Docker

```bash
docker compose up --build
```

The API and Ollama containers are started automatically. Pull the model into the Ollama container once:

```bash
docker exec -it cert_extract_ai_ollama ollama pull llama3.1:8b
```

## Environment Variables

```env
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
DATABASE_URL=sqlite:///certificates.db
MAX_UPLOAD_SIZE_MB=20
OCR_TIMEOUT_SECONDS=30
LLM_TIMEOUT_SECONDS=60
```

## API

Health:

```bash
curl http://localhost:8000/api/v1/health
```

OCR only:

```bash
curl -F "file=@certificate.png" http://localhost:8000/api/v1/certificate/ocr
```

Certificate extraction:

```bash
curl -F "file=@certificate.pdf" http://localhost:8000/api/v1/certificate/extract
```

Custom schema extraction:

```bash
curl \
  -F "file=@certificate.pdf" \
  -F 'schema={"name":"","college":"","cgpa":""}' \
  http://localhost:8000/api/v1/certificate/extract-schema
```

Extraction history:

```bash
curl http://localhost:8000/api/v1/extractions
curl http://localhost:8000/api/v1/extractions/1
```

## Response Schema

Missing values are returned as `null`.

```json
{
  "success": true,
  "data": {
    "certificateId": null,
    "organizationName": null,
    "certificateTitle": null,
    "recipientName": null,
    "courseName": null,
    "achievementDescription": null,
    "completionDate": null,
    "issuerName": null,
    "issuerDesignation": null,
    "verificationUrl": null
  }
}
```

## Tests

```bash
npm test
```
