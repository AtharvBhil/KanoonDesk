import { NextRequest, NextResponse } from "next/server";
import {
  generateLegalNotice,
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
  validateLanguage,
} from "@/lib/request_validation";

const ALLOWED_MODEL_IDS = GEMINI_MODELS.map((m) => m.id);

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "notice",
      maxRequests: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertJsonContentType(req);
    const body = await parseJsonBody(req, 128 * 1024);
    const scenarioTitle = sanitizeBoundedString(body.scenarioTitle, {
      field: "scenarioTitle",
      maxLength: 500,
      required: true,
      emptyMessage: "Matter / Dispute title cannot be empty.",
    });
    const senderName = sanitizeBoundedString(body.senderName, {
      field: "senderName",
      maxLength: 500,
      required: true,
      emptyMessage: "Sender details cannot be empty.",
    });
    const recipientName = sanitizeBoundedString(body.recipientName, {
      field: "recipientName",
      maxLength: 500,
      required: true,
      emptyMessage: "Recipient details cannot be empty.",
    });
    const claimAmount = sanitizeBoundedString(body.claimAmount, {
      field: "claimAmount",
      maxLength: 200,
      required: false,
    });
    const factsSummary = sanitizeBoundedString(body.factsSummary, {
      field: "factsSummary",
      maxLength: 8000,
      required: true,
      emptyMessage: "Key facts cannot be empty.",
    });
    const demands = sanitizeBoundedString(body.demands, {
      field: "demands",
      maxLength: 4000,
      required: true,
      emptyMessage: "Specific demands cannot be empty.",
    });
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

    const result = await generateLegalNotice(
      scenarioTitle,
      senderName,
      recipientName,
      claimAmount,
      factsSummary,
      demands,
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
