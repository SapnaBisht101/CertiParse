from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.api.routes import certificate, health
from app.db.database import init_db


def create_app() -> FastAPI:
    app = FastAPI(
        title="CertExtractAI",
        description="Convert uploaded certificate PDFs and images into structured JSON using OCR and Ollama.",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    @app.on_event("startup")
    def on_startup() -> None:
        init_db()

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(status_code=500, content={"detail": "Internal server error."})

    app.include_router(health.router)
    app.include_router(certificate.router)
    return app


app = create_app()
