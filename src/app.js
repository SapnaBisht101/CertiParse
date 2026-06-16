import cors from "cors";
import express from "express";

import { CertExtractError } from "./errors.js";
import { certificateRouter } from "./routes/certificate.js";
import { docsRouter } from "./routes/docs.js";
import { healthRouter } from "./routes/health.js";

export const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/", (request, response) => {
    response.json({
      name: "CertExtractAI",
      status: "UP",
      health: "/api/v1/health",
      docs: "/api-docs",
      endpoints: {
        ocr: "/api/v1/certificate/ocr",
        extract: "/api/v1/certificate/extract",
        extractSchema: "/api/v1/certificate/extract-schema",
        history: "/api/v1/extractions"
      }
    });
  });

  app.use(docsRouter);
  app.use("/api/v1", healthRouter);
  app.use("/api/v1", certificateRouter);

  app.use((error, request, response, next) => {
    if (error instanceof CertExtractError) {
      response.status(error.statusCode).json({ detail: error.detail });
      return;
    }

    if (error && error.code === "SQLITE_ERROR") {
      response.status(500).json({ detail: "Database failure." });
      return;
    }

    response.status(500).json({ detail: "Internal server error." });
  });

  return app;
};
