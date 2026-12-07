import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/gemini_engine";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate_limit";
import {
  assertJsonContentType,
  assertLocalConfigWriteAllowed,
  assertSameOriginRequest,
  errorResponseFromException,
  parseJsonBody,
  validateOptionalApiKey,
} from "@/lib/request_validation";

const ENV_LOCAL_PATH = path.join(process.cwd(), ".env.local");

export async function GET() {
  return NextResponse.json({
    hasServerKey: Boolean(resolveApiKey(null)),
  });
}

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "config",
      maxRequests: 20,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertSameOriginRequest(req);
    assertLocalConfigWriteAllowed(req);
    assertJsonContentType(req);

    const body = await parseJsonBody(req, 16 * 1024);
    const apiKey = validateOptionalApiKey(body.apiKey);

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
    const nextContent =
      lines.filter((l, i) => l !== "" || i < lines.length - 1).join("\n") + "\n";

    fs.writeFileSync(ENV_LOCAL_PATH, nextContent, {
      encoding: "utf-8",
      mode: 0o600,
    });
    process.env.GEMINI_API_KEY = apiKey;

    return NextResponse.json({ success: true, hasServerKey: true });
  } catch (err) {
    return errorResponseFromException(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const rl = checkRateLimit(req, {
      namespace: "config",
      maxRequests: 20,
      windowMs: 60_000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    assertSameOriginRequest(req);
    assertLocalConfigWriteAllowed(req);

    if (fs.existsSync(ENV_LOCAL_PATH)) {
      const existing = fs.readFileSync(ENV_LOCAL_PATH, "utf-8");
      const filtered = existing
        .split(/\r?\n/)
        .filter((line) => !line.startsWith("GEMINI_API_KEY="))
        .join("\n")
        .trim();
      if (filtered) {
        fs.writeFileSync(ENV_LOCAL_PATH, filtered + "\n", {
          encoding: "utf-8",
          mode: 0o600,
        });
      } else {
        fs.unlinkSync(ENV_LOCAL_PATH);
      }
    }
    delete process.env.GEMINI_API_KEY;
    return NextResponse.json({ success: true, hasServerKey: false });
  } catch (err) {
    return errorResponseFromException(err);
  }
}
