import assert from "node:assert/strict";
import test from "node:test";

import { EmptyFileError, UnsupportedFileTypeError } from "../src/errors.js";
import { ExtractionService } from "../src/services/extractionService.js";
import { CERTIFICATE_SCHEMA } from "../src/services/ollamaService.js";

const upload = (originalname, buffer = Buffer.from("file-content")) => ({ originalname, buffer });

class FakeRepository {
  constructor() {
    this.created = [];
  }

  async create(payload) {
    this.created.push(payload);
  }
}

const fakeOcrService = {
  async extractTextFromImage() {
    return "image ocr text";
  },
  async extractTextFromPdf() {
    return "pdf ocr text";
  }
};

const fakeOllamaService = {
  model: "fake-model",
  async extractCertificateJson() {
    return Object.fromEntries(Object.keys(CERTIFICATE_SCHEMA).map((key) => [key, null]));
  },
  async extractDynamicJson(text, schema) {
    return Object.fromEntries(Object.keys(schema).map((key) => [key, `value:${key}`]));
  }
};

test("rejects unsupported file types", async () => {
  const service = new ExtractionService({
    repository: new FakeRepository(),
    ocrService: fakeOcrService,
    ollamaService: fakeOllamaService
  });

  await assert.rejects(() => service.extractOcr(upload("notes.txt")), UnsupportedFileTypeError);
});

test("rejects empty files", async () => {
  const service = new ExtractionService({
    repository: new FakeRepository(),
    ocrService: fakeOcrService,
    ollamaService: fakeOllamaService
  });

  await assert.rejects(() => service.extractOcr(upload("certificate.png", Buffer.alloc(0))), EmptyFileError);
});

test("extracts certificate data and persists history", async () => {
  const repository = new FakeRepository();
  const service = new ExtractionService({
    repository,
    ocrService: fakeOcrService,
    ollamaService: fakeOllamaService
  });

  const result = await service.extractCertificate(upload("certificate.pdf"));

  assert.deepEqual(Object.keys(result), Object.keys(CERTIFICATE_SCHEMA));
  assert.equal(repository.created[0].filename, "certificate.pdf");
  assert.equal(repository.created[0].ocrText, "pdf ocr text");
  assert.equal(repository.created[0].modelUsed, "fake-model");
});

test("extracts custom schema data", async () => {
  const service = new ExtractionService({
    repository: new FakeRepository(),
    ocrService: fakeOcrService,
    ollamaService: fakeOllamaService
  });

  const result = await service.extractSchema(upload("college.pdf"), '{"name":"","college":"","cgpa":""}');

  assert.deepEqual(result, {
    name: "value:name",
    college: "value:college",
    cgpa: "value:cgpa"
  });
});
