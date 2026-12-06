import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/gemini_engine";

const ENV_LOCAL_PATH = path.join(process.cwd(), ".env.local");

export async function GET() {
  return NextResponse.json({
    hasServerKey: Boolean(resolveApiKey(null)),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const apiKey = String(body.apiKey ?? "").trim();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "API key cannot be empty." },
        { status: 400 }
      );
    }

    let existing = "";
    if (fs.existsSync(ENV_LOCAL_PATH)) {
      existing = fs.readFileSync(ENV_LOCAL_PATH, "utf-8");
    }

    const lines = existing
      .split(/\r?\n/)
      .filter((line) => !line.startsWith("GEMINI_API_KEY="));
    lines.push(`GEMINI_API_KEY=${apiKey}`);
    const nextContent = lines.filter((l, i) => l !== "" || i < lines.length - 1).join("\n") + "\n";

    fs.writeFileSync(ENV_LOCAL_PATH, nextContent, "utf-8");
    process.env.GEMINI_API_KEY = apiKey;

    return NextResponse.json({ success: true, hasServerKey: true });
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

export async function DELETE() {
  try {
    if (fs.existsSync(ENV_LOCAL_PATH)) {
      const existing = fs.readFileSync(ENV_LOCAL_PATH, "utf-8");
      const filtered = existing
        .split(/\r?\n/)
        .filter((line) => !line.startsWith("GEMINI_API_KEY="))
        .join("\n")
        .trim();
      if (filtered) {
        fs.writeFileSync(ENV_LOCAL_PATH, filtered + "\n", "utf-8");
      } else {
        fs.unlinkSync(ENV_LOCAL_PATH);
      }
    }
    delete process.env.GEMINI_API_KEY;
    return NextResponse.json({ success: true, hasServerKey: false });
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
