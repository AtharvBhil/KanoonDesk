import { NextRequest, NextResponse } from "next/server";
import {
  answerLegalQuery,
  DEFAULT_MODEL,
  GEMINI_MODELS,
} from "@/lib/gemini_engine";
import {
  errorResponseFromException,
  parseJsonBody,
  resolveAllowedModel,
  sanitizeBoundedString,
  validateChatHistory,
  validateOptionalApiKey,
} from "@/lib/request_validation";

const ALLOWED_MODEL_IDS = GEMINI_MODELS.map((m) => m.id);

export async function POST(req: NextRequest) {
  try {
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
    const apiKey = validateOptionalApiKey(body.apiKey);
    const modelName = resolveAllowedModel(
      body.modelName,
      ALLOWED_MODEL_IDS,
      DEFAULT_MODEL
    );

    const result = await answerLegalQuery(
      userQuery,
      documentContext,
      chatHistory,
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
