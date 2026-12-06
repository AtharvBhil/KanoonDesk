import { NextRequest, NextResponse } from "next/server";
import { generateSpeechAudio } from "@/lib/gemini_engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      text = "",
      language = "en",
      apiKey = null,
    } = body;

    const result = await generateSpeechAudio(
      String(text),
      String(language),
      apiKey
    );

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
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
