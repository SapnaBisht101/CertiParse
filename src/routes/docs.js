import { Router } from "express";

export const docsRouter = Router();

const certificateDataSchema = {
  type: "object",
  properties: {
    certificateId: { type: "string", nullable: true, example: "5005D63D-29C8-446C-A521-FE9509D71B5B" },
    organizationName: { type: "string", nullable: true, example: "NATIONAL INSTITUTE OF TECHNOLOGY BOTTLEPUR" },
    certificateTitle: { type: "string", nullable: true, example: "CERTIFICATE OF MONDAY" },
    recipientName: { type: "string", nullable: true, example: "Vinay Kumar" },
    courseName: { type: "string", nullable: true, example: "COURSE NAME" },
    achievementDescription: {
      type: "string",
      nullable: true,
      example: "outstanding dedication and successful completion of the prestigious program"
    },
    completionDate: { type: "string", nullable: true, example: "April 6, 2026" },
    issuerName: { type: "string", nullable: true, example: "Sapna Bisht" },
    issuerDesignation: { type: "string", nullable: true, example: "Professor Dean" },
    verificationUrl: { type: "string", nullable: true, example: null }
  }
};

const fileUploadRequest = {
  required: true,
  content: {
    "multipart/form-data": {
      schema: {
        type: "object",
        required: ["file"],
        properties: {
          file: {
            type: "string",
            format: "binary",
            description: "Certificate PDF, PNG, JPG, or JPEG file"
          }
        }
      }
    }
  }
};

const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "CertExtractAI API",
    version: "1.0.0",
    description: "Upload certificate PDFs/images, read OCR text, and extract structured JSON."
  },
  servers: [{ url: "/api/v1" }],
  paths: {
    "/health": {
      get: {
        summary: "Check API health",
        responses: {
          200: {
            description: "API is running",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "UP" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/certificate/ocr": {
      post: {
        summary: "Extract OCR text from a certificate",
        requestBody: fileUploadRequest,
        responses: {
          200: {
            description: "Extracted OCR text",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    text: { type: "string", example: "CERTIFICATE ID: 5005D63D..." }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/certificate/extract": {
      post: {
        summary: "Extract structured JSON from a certificate",
        requestBody: fileUploadRequest,
        responses: {
          200: {
            description: "Structured certificate data",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: certificateDataSchema
                  }
                }
              }
            }
          }
        }
      }
    },
    "/certificate/extract-schema": {
      post: {
        summary: "Extract JSON using a custom schema",
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file", "schema"],
                properties: {
                  file: {
                    type: "string",
                    format: "binary",
                    description: "Certificate PDF, PNG, JPG, or JPEG file"
                  },
                  schema: {
                    type: "string",
                    example: "{\"name\":\"\",\"college\":\"\",\"cgpa\":\"\"}"
                  }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: "Data matching the custom schema",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "object", additionalProperties: true }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/extractions": {
      get: {
        summary: "List extraction history",
        responses: {
          200: {
            description: "Extraction history",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { type: "object", additionalProperties: true }
                }
              }
            }
          }
        }
      }
    },
    "/extractions/{extractionId}": {
      get: {
        summary: "Get one extraction by ID",
        parameters: [
          {
            name: "extractionId",
            in: "path",
            required: true,
            schema: { type: "integer", example: 1 }
          }
        ],
        responses: {
          200: {
            description: "Extraction details",
            content: {
              "application/json": {
                schema: { type: "object", additionalProperties: true }
              }
            }
          },
          404: {
            description: "Extraction not found"
          }
        }
      }
    }
  }
};

const swaggerHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>CertExtractAI API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: "/api-docs/openapi.json",
          dom_id: "#swagger-ui"
        });
      };
    </script>
  </body>
</html>`;

docsRouter.get("/api-docs/openapi.json", (request, response) => {
  response.json(openApiSpec);
});

docsRouter.get("/api-docs", (request, response) => {
  response.type("html").send(swaggerHtml);
});
