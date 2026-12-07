import { NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/gemini_engine";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "KanoonDesk",
    hasServerKey: Boolean(resolveApiKey(null)),
    timestamp: new Date().toISOString(),
  });
}
