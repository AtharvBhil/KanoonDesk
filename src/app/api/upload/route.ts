import { NextRequest, NextResponse } from "next/server";
import {
  extractTextFromPdf,
  extractTextFromImages,
  DEFAULT_MODEL,
} from "@/lib/gemini_engine";
import { validateLegalDocument } from "@/lib/document_validator";

export async function POST(req: NextRequest) {
  try {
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

    const apiKey = formData.get("apiKey")?.toString() || null;
    const modelName = formData.get("modelName")?.toString() || DEFAULT_MODEL;

    if (files.length === 0) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const imageBatch: { buffer: Buffer; mimeType: string; fileName: string }[] =
      [];
    const textChunks: string[] = [];
    let totalPages = 0;
    let hasPdf = false;

    for (const file of files) {
      const fileName = file.name || "uploaded_document";
      const mimeType = file.type || "";
      const lowerName = fileName.toLowerCase();
      const buffer = Buffer.from(await file.arrayBuffer());

      const isImage =
        mimeType.startsWith("image/") ||
        /\.(png|jpe?g|webp|heic|heif)$/i.test(lowerName);

      if (lowerName.endsWith(".pdf") || mimeType === "application/pdf") {
        hasPdf = true;
        const extracted = await extractTextFromPdf(buffer);
        if (extracted.text.trim()) {
          textChunks.push(extracted.text.trim());
        }
        totalPages += extracted.pages;
      } else if (isImage) {
        imageBatch.push({
          buffer,
          mimeType: mimeType || "image/jpeg",
          fileName,
        });
      } else {
        const txt = buffer.toString("utf-8").trim();
        if (txt) textChunks.push(txt);
        totalPages += 1;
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
    const displayName =
      files.length === 1
        ? files[0].name || "captured_document.jpg"
        : `${files[0].name.replace(/\.[^.]+$/, "")} (+${files.length - 1} more pages)`;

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
    return NextResponse.json(
      {
        error: `Failed to process upload: ${err instanceof Error ? err.message : String(err)}`,
      },
      { status: 500 }
    );
  }
}
