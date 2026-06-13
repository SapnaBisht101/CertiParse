import dotenv from "dotenv";

dotenv.config();

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const config = {
  port: toInt(process.env.PORT, 8000),
  ollamaHost: (process.env.OLLAMA_HOST || "http://localhost:11434").replace(/\/+$/, ""),
  ollamaModel: process.env.OLLAMA_MODEL || "llama3.1:8b",
  databaseUrl: process.env.DATABASE_URL || "sqlite:///certificates.db",
  maxUploadSizeMb: toInt(process.env.MAX_UPLOAD_SIZE_MB, 20),
  ocrTimeoutSeconds: toInt(process.env.OCR_TIMEOUT_SECONDS, 30),
  llmTimeoutSeconds: toInt(process.env.LLM_TIMEOUT_SECONDS, 60)
};

export const maxUploadSizeBytes = config.maxUploadSizeMb * 1024 * 1024;

