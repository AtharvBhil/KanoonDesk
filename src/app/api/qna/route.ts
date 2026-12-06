import { NextRequest, NextResponse } from "next/server";
import {
  answerLegalQuery,
  DEFAULT_MODEL,
  ChatMessage,
} from "@/lib/gemini_engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      userQuery = "",
      documentContext = "",
      chatHistory = [] as ChatMessage[],
      apiKey = null,
      modelName = DEFAULT_MODEL,
    } = body;

    if (!String(userQuery).trim()) {
      return NextResponse.json(
        { success: false, error: "Query cannot be empty." },
        { status: 400 }
      );
    }

    const result = await answerLegalQuery(
      String(userQuery),
      String(documentContext),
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
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
