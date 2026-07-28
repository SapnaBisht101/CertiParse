import { GoogleGenAI } from "@google/genai";

import { config } from "../config.js";
import {
  GeminiAuthenticationError,
  GeminiConfigurationError,
  GeminiProjectAccessError,
  GeminiRateLimitError,
  GeminiUnavailableError,
  InvalidModelResponseError
} from "../errors.js";

export const CERTIFICATE_SCHEMA = {
  certificateId: "",
  organizationName: "",
  certificateTitle: "",
  recipientName: "",
  courseName: "",
  achievementDescription: "",
  completionDate: "",
  issuerName: "",
  issuerDesignation: "",
  verificationUrl: ""
};

const certificateFieldDescriptions = {
  certificateId: "The certificate ID or serial number.",
  organizationName: "The organization that issued the certificate, not the recipient or signer.",
  certificateTitle: "The certificate heading or title.",
  recipientName: "The person to whom the certificate is presented.",
  courseName: "The full course, program, or subject name. Join adjacent OCR lines only when they form one title.",
  achievementDescription: "The achievement statement copied from the document, without paraphrasing.",
  completionDate: "The stated completion, issue, or award date.",
  issuerName: "The named issuer or signatory.",
  issuerDesignation: "The issuer's designation only. Do not include QR-code labels such as Scan to Verify.",
  verificationUrl: "A printed verification URL only. Do not invent a URL from a QR code."
};

const coerceSchema = (data, schema) =>
  Object.fromEntries(Object.keys(schema).map((key) => [key, data[key] ?? null]));

const buildResponseSchema = (schema, descriptions = {}) => ({
  type: "object",
  properties: Object.fromEntries(
    Object.keys(schema).map((key) => [
      key,
      {
        type: ["string", "null"],
        description: descriptions[key] || `The value for ${key}, or null when it is not explicitly present.`
      }
    ])
  ),
  required: Object.keys(schema),
  additionalProperties: false
});

const withTimeout = async (promiseFactory, seconds) => {
  let timeout;
  const timeoutPromise = new Promise((_, reject) => {
    timeout = setTimeout(() => reject(new GeminiUnavailableError()), seconds * 1000);
  });
  try {
    return await Promise.race([promiseFactory(), timeoutPromise]);
  } finally {
    clearTimeout(timeout);
  }
};

export class GeminiService {
  constructor({
    apiKey = config.geminiApiKey,
    model = config.geminiModel,
    timeoutSeconds = config.llmTimeoutSeconds,
    client
  } = {}) {
    this.apiKey = apiKey;
    this.model = model;
    this.timeoutSeconds = timeoutSeconds;
    this.client = client;
  }

  async extractCertificateJson(text) {
    return this.extractJson(text, CERTIFICATE_SCHEMA, certificateFieldDescriptions, "certificate");
  }

  async extractDynamicJson(text, schema) {
    return this.extractJson(text, schema, {}, "document");
  }

  async extractJson(text, schema, descriptions, documentType) {
    const prompt = `You are a precise ${documentType} information-extraction engine.

Extract values only when they are explicitly present in the supplied document text.
Never invent, paraphrase, or combine unrelated lines.
Preserve the document's wording and capitalization when possible.
For text broken across adjacent OCR lines, join the lines only when they form one phrase.
Return null when a requested value is absent or uncertain.

Document text:

${text}`;

    const response = await this.generate(prompt, buildResponseSchema(schema, descriptions));
    let data;
    try {
      data = JSON.parse(response.output_text || "");
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Response is not an object");
      }
    } catch {
      throw new InvalidModelResponseError();
    }
    return coerceSchema(data, schema);
  }

  async generate(input, responseSchema) {
    if (!this.apiKey && !this.client) {
      throw new GeminiConfigurationError();
    }

    const client = this.client || new GoogleGenAI({ apiKey: this.apiKey });
    try {
      return await withTimeout(
        () =>
          client.interactions.create({
            model: this.model,
            input,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: responseSchema
            }
          }),
        this.timeoutSeconds
      );
    } catch (error) {
      if (error instanceof GeminiUnavailableError) {
        throw error;
      }
      if (error?.status === 401) {
        throw new GeminiAuthenticationError();
      }
      if (error?.status === 403) {
        throw new GeminiProjectAccessError();
      }
      if (error?.status === 429) {
        throw new GeminiRateLimitError();
      }
      if (error?.status >= 500 || error instanceof TypeError) {
        throw new GeminiUnavailableError();
      }
      throw error;
    }
  }
}
