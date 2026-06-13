import path from "node:path";

import { maxUploadSizeBytes } from "../config.js";
import { EmptyFileError, FileTooLargeError, UnsupportedFileTypeError } from "../errors.js";
import { ExtractionRepository } from "../repositories/extractionRepository.js";
import { OCRService } from "./ocrService.js";
import { OllamaService } from "./ollamaService.js";

const SUPPORTED_EXTENSIONS = new Set([".pdf", ".png", ".jpg", ".jpeg"]);
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);

export class ExtractionService {
  constructor({
    repository = new ExtractionRepository(),
    ocrService = new OCRService(),
    ollamaService = new OllamaService()
  } = {}) {
    this.repository = repository;
    this.ocrService = ocrService;
    this.ollamaService = ollamaService;
  }

  async extractOcr(file) {
    const { filename, buffer, extension } = this.readValidatedUpload(file);
    return this.extractText(filename, buffer, extension);
  }

  async extractCertificate(file) {
    const { filename, buffer, extension } = this.readValidatedUpload(file);
    const ocrText = await this.extractText(filename, buffer, extension);
    const extractedJson = await this.ollamaService.extractCertificateJson(ocrText);
    await this.repository.create({
      filename,
      ocrText,
      extractedJson,
      modelUsed: this.ollamaService.model
    });
    return extractedJson;
  }

  async extractSchema(file, schemaJson) {
    const schema = this.parseSchema(schemaJson);
    const { filename, buffer, extension } = this.readValidatedUpload(file);
    const ocrText = await this.extractText(filename, buffer, extension);
    const extractedJson = await this.ollamaService.extractDynamicJson(ocrText, schema);
    await this.repository.create({
      filename,
      ocrText,
      extractedJson,
      modelUsed: this.ollamaService.model
    });
    return extractedJson;
  }

  readValidatedUpload(file) {
    if (!file) {
      throw new EmptyFileError();
    }

    const filename = file.originalname || "";
    const extension = path.extname(filename).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(extension)) {
      throw new UnsupportedFileTypeError();
    }

    if (!file.buffer || file.buffer.length === 0) {
      throw new EmptyFileError();
    }
    if (file.buffer.length > maxUploadSizeBytes) {
      throw new FileTooLargeError();
    }

    return { filename, buffer: file.buffer, extension };
  }

  async extractText(filename, buffer, extension) {
    if (extension === ".pdf") {
      return this.ocrService.extractTextFromPdf(buffer);
    }
    if (IMAGE_EXTENSIONS.has(extension)) {
      return this.ocrService.extractTextFromImage(buffer, extension);
    }
    throw new UnsupportedFileTypeError();
  }

  parseSchema(schemaJson) {
    let parsed;
    try {
      parsed = JSON.parse(schemaJson);
    } catch (error) {
      throw new Error("schema must be valid JSON");
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || Object.keys(parsed).length === 0) {
      throw new Error("schema must be a non-empty JSON object");
    }
    return parsed;
  }
}

