import assert from "node:assert/strict";
import test from "node:test";

import {
  GeminiAuthenticationError,
  GeminiConfigurationError,
  GeminiProjectAccessError,
  GeminiRateLimitError,
  InvalidModelResponseError
} from "../src/errors.js";
import { CERTIFICATE_SCHEMA, GeminiService } from "../src/services/geminiService.js";

const certificateText = `
CERTIFICATE ID: D9904405-08E9-47D1-B3F1-8BA4F3B70523
NATIONAL INSTITUTE OF TECHNOLOGY BOTTLEPUR
CERTIFICATE OF SUCCESS
Proudly Presented To
Sky
ARTIFICIAL INTELLIGENCE AND MACHINE
LEARNING
Sapna Bisht
Professor Dean Scan to Verify`;

const makeClient = (outputText) => ({
  interactions: {
    async create(request) {
      return { output_text: typeof outputText === "function" ? outputText(request) : outputText };
    }
  }
});

test("extracts and normalizes a structured Gemini certificate response", async () => {
  const service = new GeminiService({
    client: makeClient(JSON.stringify({
      certificateId: "D9904405-08E9-47D1-B3F1-8BA4F3B70523",
      organizationName: "NATIONAL INSTITUTE OF TECHNOLOGY BOTTLEPUR",
      certificateTitle: "CERTIFICATE OF SUCCESS",
      recipientName: "Sky",
      courseName: "ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING",
      achievementDescription: null,
      completionDate: null,
      issuerName: "Sapna Bisht",
      issuerDesignation: "Professor Dean",
      verificationUrl: null
    }))
  });

  const result = await service.extractCertificateJson(certificateText);

  assert.deepEqual(Object.keys(result), Object.keys(CERTIFICATE_SCHEMA));
  assert.equal(result.organizationName, "NATIONAL INSTITUTE OF TECHNOLOGY BOTTLEPUR");
  assert.equal(result.courseName, "ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING");
  assert.equal(result.issuerDesignation, "Professor Dean");
});

test("requests a nullable structured response schema and grounded instructions", async () => {
  const service = new GeminiService({
    client: makeClient((request) => {
      assert.equal(request.response_format.mime_type, "application/json");
      assert.deepEqual(request.response_format.schema.properties.recipientName.type, ["string", "null"]);
      assert.match(request.input, /Never invent, paraphrase, or combine unrelated lines/);
      return JSON.stringify({});
    })
  });

  const result = await service.extractCertificateJson(certificateText);
  assert.equal(result.recipientName, null);
});

test("rejects invalid Gemini JSON", async () => {
  const service = new GeminiService({ client: makeClient("not json") });
  await assert.rejects(() => service.extractCertificateJson(certificateText), InvalidModelResponseError);
});

test("requires an API key when no Gemini client is injected", async () => {
  const service = new GeminiService({ apiKey: "" });
  await assert.rejects(() => service.extractCertificateJson(certificateText), GeminiConfigurationError);
});

test("maps Gemini authentication, project-access, and rate-limit failures to API errors", async () => {
  const authenticationClient = {
    interactions: { async create() { throw { status: 401 }; } }
  };
  const rateLimitClient = {
    interactions: { async create() { throw { status: 429 }; } }
  };
  const deniedProjectClient = {
    interactions: { async create() { throw { status: 403 }; } }
  };

  await assert.rejects(
    () => new GeminiService({ client: authenticationClient }).extractCertificateJson(certificateText),
    GeminiAuthenticationError
  );
  await assert.rejects(
    () => new GeminiService({ client: deniedProjectClient }).extractCertificateJson(certificateText),
    GeminiProjectAccessError
  );
  await assert.rejects(
    () => new GeminiService({ client: rateLimitClient }).extractCertificateJson(certificateText),
    GeminiRateLimitError
  );
});
