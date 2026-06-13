import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

import { config } from "../config.js";
import { CorruptedPdfError, OcrFailureError } from "../errors.js";

const execFileAsync = promisify(execFile);

const withTimeout = async (promiseFactory, seconds, errorFactory) => {
  let timeout;
  const timeoutPromise = new Promise((_, reject) => {
    timeout = setTimeout(() => reject(errorFactory()), seconds * 1000);
  });
  try {
    return await Promise.race([promiseFactory(), timeoutPromise]);
  } finally {
    clearTimeout(timeout);
  }
};

const makeWorkDir = () => mkdtemp(path.join(os.tmpdir(), "cert-extract-"));

export class OCRService {
  async extractTextFromImage(buffer, extension = ".png") {
    return withTimeout(
      async () => {
        const dir = await makeWorkDir();
        try {
          const imagePath = path.join(dir, `upload${extension}`);
          await writeFile(imagePath, buffer);
          const { stdout } = await execFileAsync("tesseract", [imagePath, "stdout"]);
          return stdout.trim();
        } catch (error) {
          throw new OcrFailureError();
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      },
      config.ocrTimeoutSeconds,
      () => new OcrFailureError()
    );
  }

  async extractTextFromPdf(buffer) {
    const directText = await this.extractDirectPdfText(buffer);
    if (directText) {
      return directText;
    }
    return this.extractScannedPdfText(buffer);
  }

  async extractDirectPdfText(buffer) {
    try {
      const parsed = await pdfParse(buffer);
      return (parsed.text || "").trim();
    } catch (error) {
      throw new CorruptedPdfError();
    }
  }

  async extractScannedPdfText(buffer) {
    return withTimeout(
      async () => {
        const dir = await makeWorkDir();
        try {
          const pdfPath = path.join(dir, "upload.pdf");
          const outputPrefix = path.join(dir, "page");
          await writeFile(pdfPath, buffer);
          await execFileAsync("pdftoppm", ["-png", pdfPath, outputPrefix]);
          const pages = (await readdir(dir))
            .filter((file) => /^page-\d+\.png$/.test(file))
            .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

          const pageTexts = [];
          for (const page of pages) {
            const { stdout } = await execFileAsync("tesseract", [path.join(dir, page), "stdout"]);
            pageTexts.push(stdout.trim());
          }
          return pageTexts.join("\n").trim();
        } catch (error) {
          throw new OcrFailureError();
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      },
      config.ocrTimeoutSeconds,
      () => new OcrFailureError()
    );
  }
}
