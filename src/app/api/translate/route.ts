import { NextRequest, NextResponse } from "next/server";
import { translateLegalText, DEFAULT_MODEL } from "@/lib/gemini_engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      text = "",
      targetLanguage = "en",
      apiKey = null,
      modelName = DEFAULT_MODEL,
    } = body;

    const result = await translateLegalText(
      String(text),
      String(targetLanguage),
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
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
