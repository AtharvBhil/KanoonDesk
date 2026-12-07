import { NextRequest, NextResponse } from "next/server";
import {
  simplifyLegalDocument,
  DEFAULT_MODEL,
  GEMINI_MODELS,
} from "@/lib/gemini_engine";
import {
  errorResponseFromException,
  parseJsonBody,
  resolveAllowedModel,
  sanitizeBoundedString,
  validateOptionalApiKey,
} from "@/lib/request_validation";

const ALLOWED_MODEL_IDS = GEMINI_MODELS.map((m) => m.id);

export async function POST(req: NextRequest) {
  try {
    const body = await parseJsonBody(req, 512 * 1024);
    const documentText = sanitizeBoundedString(body.documentText, {
      field: "documentText",
      maxLength: 30000,
      required: true,
      emptyMessage: "Document text is empty.",
      neutralizeDelimiters: true,
    });
    const apiKey = validateOptionalApiKey(body.apiKey);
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
