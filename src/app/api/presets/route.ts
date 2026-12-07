import { NextResponse } from "next/server";
import {
  CITIZEN_SCENARIOS,
  LEGAL_DISCLAIMER_TEXT,
  LEGAL_JARGON_DICT,
  SUPPORTED_LANGUAGES,
} from "@/lib/legal_knowledge";
import { GEMINI_MODELS, resolveApiKey } from "@/lib/gemini_engine";

export async function GET() {
  return NextResponse.json({
    scenarios: CITIZEN_SCENARIOS,
    jargon: LEGAL_JARGON_DICT,
    models: GEMINI_MODELS,
    languages: SUPPORTED_LANGUAGES,
    disclaimer: LEGAL_DISCLAIMER_TEXT,
    hasServerKey: Boolean(resolveApiKey(null)),
  });
}
