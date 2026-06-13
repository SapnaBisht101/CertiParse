import { Router } from "express";
import multer from "multer";

import { CertExtractError } from "../errors.js";
import { ExtractionRepository } from "../repositories/extractionRepository.js";
import { ExtractionService } from "../services/extractionService.js";

const upload = multer({ storage: multer.memoryStorage() });

export const certificateRouter = Router();

const service = new ExtractionService();
const repository = new ExtractionRepository();

certificateRouter.post("/certificate/ocr", upload.single("file"), async (request, response, next) => {
  try {
    const text = await service.extractOcr(request.file);
    response.json({ text });
  } catch (error) {
    next(error);
  }
});

certificateRouter.post("/certificate/extract", upload.single("file"), async (request, response, next) => {
  try {
    const data = await service.extractCertificate(request.file);
    response.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

certificateRouter.post("/certificate/extract-schema", upload.single("file"), async (request, response, next) => {
  try {
    const data = await service.extractSchema(request.file, request.body.schema);
    response.json({ success: true, data });
  } catch (error) {
    if (error instanceof CertExtractError) {
      next(error);
      return;
    }
    response.status(400).json({ detail: error.message });
  }
});

certificateRouter.get("/extractions", async (request, response, next) => {
  try {
    response.json(await repository.list());
  } catch (error) {
    next(error);
  }
});

certificateRouter.get("/extractions/:extractionId", async (request, response, next) => {
  try {
    const extraction = await repository.get(Number.parseInt(request.params.extractionId, 10));
    if (!extraction) {
      response.status(404).json({ detail: "Extraction not found." });
      return;
    }
    response.json(extraction);
  } catch (error) {
    next(error);
  }
});

