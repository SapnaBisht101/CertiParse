import { config } from "../config.js";
import { InvalidModelResponseError, OllamaUnavailableError } from "../errors.js";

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

const coerceSchema = (data, schema) =>
  Object.fromEntries(Object.keys(schema).map((key) => [key, data[key] ?? null]));

export class OllamaService {
  constructor() {
    this.host = config.ollamaHost;
    this.model = config.ollamaModel;
  }

  async extractCertificateJson(text) {
    const prompt = `You are an information extraction engine.

Extract all certificate information.

Return ONLY valid JSON.

Do not explain.

Do not write markdown.

If information is unavailable return null.

JSON Schema:

${JSON.stringify(CERTIFICATE_SCHEMA, null, 2)}

Certificate Text:

${text}`;
    const data = await this.generate(prompt);
    return coerceSchema(data, CERTIFICATE_SCHEMA);
  }

  async extractDynamicJson(text, schema) {
    const prompt = `You are an information extraction engine.

Extract information from the provided document text according to the requested JSON schema.

Return ONLY valid JSON.

Do not explain.

Do not write markdown.

If information is unavailable return null.

JSON Schema:

${JSON.stringify(schema, null, 2)}

Document Text:

${text}`;
    const data = await this.generate(prompt);
    return coerceSchema(data, schema);
  }

  async generate(prompt) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.llmTimeoutSeconds * 1000);

    let response;
    try {
      response = await fetch(`${this.host}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          prompt,
          stream: false,
          format: "json"
        }),
        signal: controller.signal
      });
    } catch (error) {
      throw new OllamaUnavailableError();
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new OllamaUnavailableError();
    }

    try {
      const body = await response.json();
      const parsed = JSON.parse(body.response || "");
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new InvalidModelResponseError();
      }
      return parsed;
    } catch (error) {
      if (error instanceof InvalidModelResponseError) {
        throw error;
      }
      throw new InvalidModelResponseError();
    }
  }
}

