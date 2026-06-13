import { all, get, run } from "../db/database.js";

const mapExtraction = (row) => ({
  id: row.id,
  filename: row.filename,
  uploaded_at: row.uploaded_at,
  ocr_text: row.ocr_text,
  extracted_json: JSON.parse(row.extracted_json),
  model_used: row.model_used
});

export class ExtractionRepository {
  async create({ filename, ocrText, extractedJson, modelUsed }) {
    const uploadedAt = new Date().toISOString();
    const result = await run(
      `
        INSERT INTO certificate_extractions
          (filename, uploaded_at, ocr_text, extracted_json, model_used)
        VALUES (?, ?, ?, ?, ?)
      `,
      [filename, uploadedAt, ocrText, JSON.stringify(extractedJson), modelUsed]
    );
    return {
      id: result.id,
      filename,
      uploaded_at: uploadedAt,
      ocr_text: ocrText,
      extracted_json: extractedJson,
      model_used: modelUsed
    };
  }

  async list() {
    const rows = await all(`
      SELECT id, filename, uploaded_at, ocr_text, extracted_json, model_used
      FROM certificate_extractions
      ORDER BY uploaded_at DESC
    `);
    return rows.map(mapExtraction);
  }

  async get(id) {
    const row = await get(
      `
        SELECT id, filename, uploaded_at, ocr_text, extracted_json, model_used
        FROM certificate_extractions
        WHERE id = ?
      `,
      [id]
    );
    return row ? mapExtraction(row) : null;
  }
}

