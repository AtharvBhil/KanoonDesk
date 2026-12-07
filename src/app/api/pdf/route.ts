import { NextRequest, NextResponse } from "next/server";
import { generatePdf } from "@/lib/pdf_generator";
import { SUPPORTED_LANGUAGES } from "@/lib/legal_knowledge";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate_limit";
import {
  assertJsonContentType,
  errorResponseFromException,
  parseJsonBody,
  RequestValidationError,
  sanitizeBoundedString,
  validateLanguage,
} from "@/lib/request_validation";

const ALLOWED_DOC_TYPES = ["summary", "notice", "scenario", "chat"] as const;
type PdfDocType = (typeof ALLOWED_DOC_TYPES)[number];

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "pdf",
      maxRequests: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertJsonContentType(req);
    const body = await parseJsonBody(req, 512 * 1024);
    const content = sanitizeBoundedString(body.content, {
      field: "content",
      maxLength: 100000,
      required: true,
      emptyMessage: "PDF content cannot be empty.",
    });
    const title =
      sanitizeBoundedString(body.title ?? "Legal Document", {
        field: "title",
        maxLength: 200,
        required: false,
      }) || "Legal Document";

    const rawDocType =
      typeof body.docType === "string" ? body.docType : "summary";
    if (!(ALLOWED_DOC_TYPES as readonly string[]).includes(rawDocType)) {
      throw new RequestValidationError(`Invalid docType: ${rawDocType}`, 400);
    }
    const docType = rawDocType as PdfDocType;

    const language = validateLanguage(body.language, SUPPORTED_LANGUAGES, "en");
    const rawFileName = sanitizeBoundedString(
      body.fileName ?? "legal_document.pdf",
      {
        field: "fileName",
        maxLength: 120,
        required: false,
      }
    );
    const safeBase =
      rawFileName.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "") ||
      "legal_document.pdf";
    const safeName = safeBase.toLowerCase().endsWith(".pdf")
      ? safeBase
      : `${safeBase}.pdf`;

    const pdfBuffer = await generatePdf(content, title, docType, language);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return errorResponseFromException(err);
  }
}
