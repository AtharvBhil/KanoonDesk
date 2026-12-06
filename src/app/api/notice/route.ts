import { NextRequest, NextResponse } from "next/server";
import { generateLegalNotice, DEFAULT_MODEL } from "@/lib/gemini_engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      scenarioTitle = "Legal Demand",
      senderName = "",
      recipientName = "",
      claimAmount = "",
      factsSummary = "",
      demands = "",
      apiKey = null,
      modelName = DEFAULT_MODEL,
    } = body;

    const result = await generateLegalNotice(
      String(scenarioTitle),
      String(senderName),
      String(recipientName),
      String(claimAmount),
      String(factsSummary),
      String(demands),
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
