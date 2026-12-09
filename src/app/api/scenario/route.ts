import { NextRequest, NextResponse } from "next/server";
import {
  findScenarioProcedure,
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
      namespace: "scenario",
      maxRequests: 30,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertJsonContentType(req);
    const body = await parseJsonBody(req, 128 * 1024);
    const problemDescription = sanitizeBoundedString(body.problemDescription, {
      field: "problemDescription",
      maxLength: 8000,
      required: true,
      emptyMessage: "Please describe your problem first.",
      neutralizeDelimiters: true,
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

    const result = await findScenarioProcedure(
      problemDescription,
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
