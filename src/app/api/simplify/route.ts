import { NextRequest, NextResponse } from "next/server";
import {
  simplifyLegalDocument,
  DEFAULT_MODEL,
  GEMINI_MODELS,
} from "@/lib/gemini_engine";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate_limit";
import {
  assertJsonContentType,
  errorResponseFromException,
  extractOptionalApiKey,
  parseJsonBody,
  resolveAllowedModel,
  sanitizeBoundedString,
} from "@/lib/request_validation";

const ALLOWED_MODEL_IDS = GEMINI_MODELS.map((m) => m.id);

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "simplify",
      maxRequests: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertJsonContentType(req);
    const body = await parseJsonBody(req, 512 * 1024);
    const documentText = sanitizeBoundedString(body.documentText, {
      field: "documentText",
      maxLength: 30000,
      required: true,
      emptyMessage: "Document text is empty.",
      neutralizeDelimiters: true,
    });
    const apiKey = extractOptionalApiKey(req, body.apiKey);
    const modelName = resolveAllowedModel(
      body.modelName,
      ALLOWED_MODEL_IDS,
      DEFAULT_MODEL
    );

    const result = await simplifyLegalDocument(documentText, apiKey, modelName);
    if (!result.success) {
      return NextResponse.json(result, {
        status: result.requiresApiKey ? 401 : 502,
      });
    }
    return NextResponse.json(result);
  } catch (err) {
    return errorResponseFromException(err);
  }
}
