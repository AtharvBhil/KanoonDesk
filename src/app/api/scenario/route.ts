import { NextRequest, NextResponse } from "next/server";
import { findScenarioProcedure, DEFAULT_MODEL } from "@/lib/gemini_engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      problemDescription = "",
      apiKey = null,
      modelName = DEFAULT_MODEL,
    } = body;

    if (!String(problemDescription).trim()) {
      return NextResponse.json(
        { success: false, error: "Please describe your problem first." },
        { status: 400 }
      );
    }

    const result = await findScenarioProcedure(
      String(problemDescription),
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
