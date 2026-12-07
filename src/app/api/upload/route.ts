import path from "path";
import { NextRequest, NextResponse } from "next/server";
import {
  extractTextFromPdf,
  extractTextFromImages,
  DEFAULT_MODEL,
  GEMINI_MODELS,
} from "@/lib/gemini_engine";
import { validateLegalDocument } from "@/lib/document_validator";
import { verifyFileMagicBytes } from "@/lib/file_signatures";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate_limit";
import {
  errorResponseFromException,
  RequestValidationError,
  resolveAllowedModel,
  validateOptionalApiKey,
} from "@/lib/request_validation";

const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per file
const MAX_TOTAL_BYTES = 25 * 1024 * 1024; // 25 MB total batch
const ALLOWED_IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/heic",
  "image/heif",
]);
const ALLOWED_MODEL_IDS = GEMINI_MODELS.map((m) => m.id);

function sanitizeUploadedFileName(rawName: string): string {
  const base = path.basename(rawName || "uploaded_document");
  return (
    base.replace(/[\x00-\x1f\x7f<>:"/\\|?*]/g, "_").slice(0, 140) ||
    "uploaded_document"
  );
}

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "upload",
      maxRequests: 25,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const formData = await req.formData();
    const multiFiles = formData.getAll("files");
    const singleFile = formData.get("file");
    const rawFiles =
      multiFiles.length > 0
        ? multiFiles
        : singleFile
          ? [singleFile]
          : [];
    const files = rawFiles.filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    if (files.length > MAX_FILES) {
      throw new RequestValidationError(
        `Too many files uploaded (max ${MAX_FILES} files per upload).`,
        400
      );
    }

    const apiKey = validateOptionalApiKey(
      formData.get("apiKey")?.toString() ??
        req.headers.get("x-gemini-api-key") ??
        null
    );
    const modelName = resolveAllowedModel(
      formData.get("modelName")?.toString(),
      ALLOWED_MODEL_IDS,
      DEFAULT_MODEL
    );

    let totalBytes = 0;
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        throw new RequestValidationError(
          `File "${sanitizeUploadedFileName(file.name)}" exceeds the 10 MB per-file limit.`,
          413
        );
      }
      totalBytes += file.size;
      if (totalBytes > MAX_TOTAL_BYTES) {
        throw new RequestValidationError(
          "Total upload size exceeds the 25 MB limit.",
          413
        );
      }
    }

    type ProcessedEntry =
      | { kind: "text"; text: string; pages: number; isPdf: boolean }
      | { kind: "image"; buffer: Buffer; mimeType: string; fileName: string };

    // Read and extract PDF/text files concurrently after verifying magic-byte signatures
    const processed = await Promise.all<ProcessedEntry>(
      files.map(async (file) => {
        const fileName = sanitizeUploadedFileName(file.name);
        const mimeType = (file.type || "").toLowerCase();
        const lowerName = fileName.toLowerCase();

        const isPdf =
          lowerName.endsWith(".pdf") || mimeType === "application/pdf";
        const isTxt =
          lowerName.endsWith(".txt") || mimeType === "text/plain";
        const isImage =
          ALLOWED_IMAGE_MIME.has(mimeType) ||
          (!mimeType && /\.(png|jpe?g|webp|heic|heif)$/i.test(lowerName)) ||
          (mimeType.startsWith("image/") &&
            /\.(png|jpe?g|webp|heic|heif)$/i.test(lowerName));

        if (!isPdf && !isTxt && !isImage) {
          throw new RequestValidationError(
            `Unsupported file type for "${fileName}". Please upload PDF, TXT, PNG, JPG, WEBP, or HEIC files.`,
            415
          );
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const fileKind = isPdf ? "pdf" : isImage ? "image" : "txt";
        if (!verifyFileMagicBytes(buffer, fileKind)) {
          throw new RequestValidationError(
            `File "${fileName}" failed content signature verification for ${fileKind.toUpperCase()}.`,
            415
          );
        }

        if (isPdf) {
          const extracted = await extractTextFromPdf(buffer);
          return {
            kind: "text",
            text: extracted.text.trim(),
            pages: extracted.pages,
            isPdf: true,
          };
        }
        if (isImage) {
          return {
            kind: "image",
            buffer,
            mimeType: mimeType || "image/jpeg",
            fileName,
          };
        }
        return {
          kind: "text",
          text: buffer.toString("utf-8").trim(),
          pages: 1,
          isPdf: false,
        };
      })
    );

    const imageBatch: { buffer: Buffer; mimeType: string; fileName: string }[] =
      [];
    const textChunks: string[] = [];
    let totalPages = 0;
    let hasPdf = false;

    for (const item of processed) {
      if (item.kind === "image") {
        imageBatch.push({
          buffer: item.buffer,
          mimeType: item.mimeType,
          fileName: item.fileName,
        });
      } else {
        if (item.isPdf) hasPdf = true;
        if (item.text) textChunks.push(item.text);
        totalPages += item.pages;
      }
    }

    if (imageBatch.length > 0) {
      const ocr = await extractTextFromImages(imageBatch, apiKey, modelName);
      if (ocr.error || ocr.text === null) {
        return NextResponse.json(
          {
            error: ocr.error || "Failed to read document photo(s).",
            requiresApiKey: Boolean(ocr.requiresApiKey),
          },
          { status: ocr.requiresApiKey ? 401 : 502 }
        );
      }
      if (ocr.text.trim()) {
        textChunks.push(ocr.text.trim());
      }
      totalPages += imageBatch.length;
    }

    const combinedText = textChunks.join("\n\n");
    const firstSafeName = sanitizeUploadedFileName(
      files[0].name || "captured_document.jpg"
    );
    const displayName =
      files.length === 1
        ? firstSafeName
        : `${firstSafeName.replace(/\.[^.]+$/, "")} (+${files.length - 1} more pages)`;

    const type: "pdf" | "txt" | "image" =
      imageBatch.length === files.length
        ? "image"
        : hasPdf
          ? "pdf"
          : "txt";

    const validation = validateLegalDocument(combinedText, displayName);

    return NextResponse.json({
      fileName: displayName,
      fileCount: files.length,
      text: combinedText,
      pages: totalPages,
      wordCount: validation.wordCount,
      type,
      validation,
    });
  } catch (err) {
    if (err instanceof RequestValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return errorResponseFromException(err);
  }
}
