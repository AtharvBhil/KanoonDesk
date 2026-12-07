import { NextRequest, NextResponse } from "next/server";
import { generateSpeechAudio } from "@/lib/gemini_engine";
import { SUPPORTED_LANGUAGES } from "@/lib/legal_knowledge";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate_limit";
import {
  assertJsonContentType,
  errorResponseFromException,
  extractOptionalApiKey,
  parseJsonBody,
  sanitizeBoundedString,
  validateLanguage,
} from "@/lib/request_validation";

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "tts",
      maxRequests: 60,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertJsonContentType(req);
    const body = await parseJsonBody(req, 64 * 1024);
    const text = sanitizeBoundedString(body.text, {
      field: "text",
      maxLength: 2500,
      required: true,
      emptyMessage: "No spoken text provided.",
    });
    const language = validateLanguage(body.language, SUPPORTED_LANGUAGES, "en");
    const apiKey = extractOptionalApiKey(req, body.apiKey);

    const result = await generateSpeechAudio(text, language, apiKey);

    if (!result.audioBuffer) {
      return NextResponse.json(
        {
          success: false,
          requiresApiKey: Boolean(result.requiresApiKey),
          error: result.error || "Failed to generate audio",
        },
        { status: result.requiresApiKey ? 401 : 502 }
      );
    }

    return new Response(new Uint8Array(result.audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": result.mimeType || "audio/wav",
        "Content-Length": String(result.audioBuffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return errorResponseFromException(err);
  }
}
