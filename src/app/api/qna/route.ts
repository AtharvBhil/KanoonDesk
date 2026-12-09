import { NextRequest, NextResponse } from "next/server";
import {
  answerLegalQuery,
  DEFAULT_MODEL,
  GEMINI_MODELS,
} from "@/lib/gemini_engine";
import { SUPPORTED_LANGUAGES } from "@/lib/legal_knowledge";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate_limit";
import {
  assertJsonContentType,
  errorResponseFromException,
  extractOptionalApiKey,
  parseJsonBody,
  resolveAllowedModel,
  sanitizeBoundedString,
  validateChatHistory,
  validateLanguage,
} from "@/lib/request_validation";

const ALLOWED_MODEL_IDS = GEMINI_MODELS.map((m) => m.id);

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "qna",
      maxRequests: 40,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertJsonContentType(req);
    const body = await parseJsonBody(req, 512 * 1024);
    const userQuery = sanitizeBoundedString(body.userQuery, {
      field: "userQuery",
      maxLength: 4000,
      required: true,
      emptyMessage: "Query cannot be empty.",
      neutralizeDelimiters: true,
    });
    const documentContext = sanitizeBoundedString(body.documentContext, {
      field: "documentContext",
      maxLength: 20000,
      required: false,
      neutralizeDelimiters: true,
    });
    const chatHistory = validateChatHistory(body.chatHistory);
    const apiKey = extractOptionalApiKey(req, body.apiKey);
    const modelName = resolveAllowedModel(
      body.modelName,
      ALLOWED_MODEL_IDS,
      DEFAULT_MODEL
    );

    const targetLanguage = validateLanguage(
      body.targetLanguage,
      SUPPORTED_LANGUAGES,
      "en"
    );

    const result = await answerLegalQuery(
      userQuery,
      documentContext,
      chatHistory,
      apiKey,
      modelName,
      targetLanguage
    );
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
