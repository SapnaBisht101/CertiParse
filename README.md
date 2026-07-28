# CertExtractAI

CertExtractAI is a Node.js API that reads certificate PDFs/images and returns structured JSON.

You can upload a certificate from Swagger UI in the browser, click `Execute`, and see the extracted JSON response.

## What This Project Does

- Accepts PDF, PNG, JPG, and JPEG certificates
- Extracts text from normal PDFs
- Uses OCR for scanned PDFs/images
- Uses Gemini API structured output to convert certificate text into JSON
- Stores extraction history in SQLite
- Provides Swagger UI for easy browser testing

## Requirements

You can run this project in two ways:

- Local setup: install Node.js, Tesseract, and Poppler on your machine, then create a Gemini API key
- Docker setup: install Docker Desktop and run everything in containers

For beginners, Docker is usually easier. For development, local setup is also fine.

## Option 1: Local Setup

### Required Software

Install these first:

- Node.js 20 or newer
- Git
- Tesseract OCR
- Poppler
- A Gemini API key

### macOS Setup

Install Homebrew if you do not already have it:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Install Tesseract and Poppler:

```bash
brew install tesseract poppler
```

Create a Gemini API key in Google AI Studio, restrict it to the Gemini API, and add it to `.env` as `GEMINI_API_KEY`. Do not commit or expose this key.

### Windows Setup

Install these:

- Node.js 20 or newer from `https://nodejs.org`
- Git from `https://git-scm.com`
- A Gemini API key from Google AI Studio
- Tesseract OCR
- Poppler

For Tesseract and Poppler, make sure both are added to your Windows `PATH`.

If you use Chocolatey, you can install them with:

```powershell
choco install tesseract poppler
```

Check that these commands work:

```powershell
node --version
npm --version
tesseract --version
pdftoppm -v
```

## Run The Project Locally

Clone the project:

```bash
git clone <your-github-repo-url>
cd "OCR TO JSON"
```

Create your `.env` file:

macOS/Linux:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
copy .env.example .env
```

Set `GEMINI_API_KEY` in `.env` to a newly created, restricted Gemini key. The default model is `gemini-3.5-flash-lite`; set `GEMINI_MODEL=gemini-3.6-flash` if you need higher extraction quality.

Install Node dependencies:

```bash
npm install
```

Start the server:

```bash
npm run dev
```

If everything is working, you should see:

```text
CertExtractAI Node backend listening on http://localhost:8000
```

## Open Swagger UI

Open this URL in your browser:

```text
http://localhost:8000/api-docs
```

To test certificate JSON extraction:

1. Expand `POST /certificate/extract`
2. Click `Try it out`
3. Choose your certificate PDF/image in the `file` field
4. Click `Execute`
5. Check the JSON response below

For OCR text only, use:

```text
POST /certificate/ocr
```

## Option 2: Docker Setup

Install Docker Desktop first:

```text
https://www.docker.com/products/docker-desktop/
```

Start the containers:

```bash
docker compose up --build
```

Then open:

```text
http://localhost:8000/api-docs
```

## API URLs

Health check:

```text
http://localhost:8000/api/v1/health
```

Swagger UI:

```text
http://localhost:8000/api-docs
```

OpenAPI JSON:

```text
http://localhost:8000/api-docs/openapi.json
```

## Test With Curl

macOS/Linux:

```bash
curl -F "file=@/full/path/to/certificate.pdf" http://localhost:8000/api/v1/certificate/extract
```

Windows PowerShell:

```powershell
curl.exe -F "file=@C:\full\path\to\certificate.pdf" http://localhost:8000/api/v1/certificate/extract
```

OCR only:

```bash
curl -F "file=@certificate.pdf" http://localhost:8000/api/v1/certificate/ocr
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

## Environment Variables

The default `.env.example` is:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
DATABASE_URL=sqlite:///certificates.db
MAX_UPLOAD_SIZE_MB=20
OCR_TIMEOUT_SECONDS=30
LLM_TIMEOUT_SECONDS=60
```

## Response Example

Missing values are returned as `null`.

```json
{
  "success": true,
  "data": {
    "certificateId": "5005D63D-29C8-446C-A521-FE9509D71B5B",
    "organizationName": "NATIONAL INSTITUTE OF TECHNOLOGY BOTTLEPUR",
    "certificateTitle": "CERTIFICATE OF MONDAY",
    "recipientName": "Vinay Kumar",
    "courseName": "COURSE NAME",
    "achievementDescription": "outstanding dedication and successful completion of the prestigious program",
    "completionDate": "April 6, 2026",
    "issuerName": "Sapna Bisht",
    "issuerDesignation": "Professor Dean",
    "verificationUrl": null
  }
}
```

## Run Tests

```bash
npm test
```

## Common Problems

### Swagger page opens but looks blank

Swagger UI loads its frontend files from `unpkg.com`. Make sure your internet connection is working.

### `/certificate/extract` returns a Gemini error

Confirm `GEMINI_API_KEY` is set to a current, restricted Gemini API key, that the selected `GEMINI_MODEL` is available to the key's project, and that the server was restarted after updating `.env`:

```bash
npm run dev
```

### OCR does not work

Check that Tesseract and Poppler are installed:

macOS/Linux:

```bash
tesseract --version
pdftoppm -v
```

Windows PowerShell:

```powershell
tesseract --version
pdftoppm -v
```

If Windows says the command is not recognized, add Tesseract and Poppler to your `PATH`, then reopen PowerShell.

### Port 8000 is already in use

Stop the other server using port `8000`, or run this app on another port:

macOS/Linux:

```bash
PORT=8001 npm run dev
```

Windows PowerShell:

```powershell
$env:PORT=8001; npm run dev
```
