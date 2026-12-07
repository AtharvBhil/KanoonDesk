import { NextRequest, NextResponse } from "next/server";
import {
  findScenarioProcedure,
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
    const body = await parseJsonBody(req, 128 * 1024);
    const problemDescription = sanitizeBoundedString(body.problemDescription, {
      field: "problemDescription",
      maxLength: 8000,
      required: true,
      emptyMessage: "Please describe your problem first.",
      neutralizeDelimiters: true,
    });
    const apiKey = validateOptionalApiKey(body.apiKey);
    const modelName = resolveAllowedModel(
      body.modelName,
      ALLOWED_MODEL_IDS,
      DEFAULT_MODEL
    );

    const result = await findScenarioProcedure(
      problemDescription,
      apiKey,
      modelName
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
