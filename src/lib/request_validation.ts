import { NextRequest, NextResponse } from "next/server";
import type { ChatMessage } from "./gemini_engine";
import { redactSecrets } from "./text_utils";

export class RequestValidationError extends Error {
  status: number;

  constructor(message: string, status: number = 400) {
    super(message);
    this.name = "RequestValidationError";
    this.status = status;
  }
}

/**
 * Safely reads and parses a JSON request body with a hard byte limit.
 */
export async function parseJsonBody(
  req: NextRequest,
  maxBytes: number = 512 * 1024
): Promise<Record<string, unknown>> {
  const contentLength = req.headers.get("content-length");
  if (contentLength) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new RequestValidationError(
        `Request payload exceeds maximum allowed size (${Math.round(maxBytes / 1024)} KB).`,
        413
      );
    }
  }

  let rawText = "";
  try {
    rawText = await req.text();
  } catch {
    throw new RequestValidationError("Failed to read request body.", 400);
  }

  if (Buffer.byteLength(rawText, "utf-8") > maxBytes) {
    throw new RequestValidationError(
      `Request payload exceeds maximum allowed size (${Math.round(maxBytes / 1024)} KB).`,
      413
    );
  }

  if (!rawText.trim()) {
    throw new RequestValidationError("Request body cannot be empty.", 400);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new RequestValidationError("Invalid JSON request body.", 400);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new RequestValidationError(
      "Request body must be a JSON object.",
      400
    );
  }

  return parsed as Record<string, unknown>;
}

/**
 * Validates optional user-supplied Gemini API key format (prevents header/env/newline injection).
 */
export function validateOptionalApiKey(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") {
    throw new RequestValidationError("API key must be a string.", 400);
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length < 10 || trimmed.length > 200 || !/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    throw new RequestValidationError(
      "Invalid API key format. Keys may only contain letters, digits, underscores, and hyphens.",
      400
    );
  }
  return trimmed;
}

/**
 * Sanitizes text sent into LLM prompts: removes null bytes, neutralizes boundary markers,
 * and enforces strict max character bounds.
 */
export function sanitizeBoundedString(
  raw: unknown,
  opts: {
    field: string;
    maxLength: number;
    required?: boolean;
    emptyMessage?: string;
    neutralizeDelimiters?: boolean;
  }
): string {
  if (raw !== undefined && raw !== null && typeof raw !== "string") {
    throw new RequestValidationError(`${opts.field} must be a string.`, 400);
  }

  let cleaned = (typeof raw === "string" ? raw : "")
    .replace(/\0/g, "")
    .trim();

  if (opts.required && !cleaned) {
    throw new RequestValidationError(
      opts.emptyMessage || `${opts.field} cannot be empty.`,
      400
    );
  }

  if (opts.neutralizeDelimiters && cleaned) {
    cleaned = cleaned.replace(
      /===\s*(BEGIN|END|UPLOADED|TEXT)[^=\n]*===/gi,
      "[section-marker]"
    );
  }

  if (cleaned.length > opts.maxLength) {
    cleaned = cleaned.slice(0, opts.maxLength);
  }

  return cleaned;
}

/**
 * Validates model ID against the allowlist, returning the fallback if omitted or unknown.
 */
export function resolveAllowedModel(
  raw: unknown,
  allowedIds: ReadonlyArray<string>,
  fallback: string
): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  return allowedIds.includes(trimmed) ? trimmed : fallback;
}

/**
 * Validates and bounds Q&A chat history to prevent malformed role/type injection.
 */
export function validateChatHistory(raw: unknown): ChatMessage[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    throw new RequestValidationError("chatHistory must be an array.", 400);
  }

  const sanitized: ChatMessage[] = [];
  for (const item of raw.slice(-10)) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if (rec.role !== "user" && rec.role !== "assistant") continue;
    if (typeof rec.content !== "string") continue;
    const content = rec.content.replace(/\0/g, "").trim().slice(0, 4000);
    if (content) {
      sanitized.push({ role: rec.role, content });
    }
  }
  return sanitized;
}

/**
 * Validates language code against supported language map.
 */
export function validateLanguage(
  raw: unknown,
  supported: Record<string, string>,
  fallback: string = "en"
): string {
  if (raw === undefined || raw === null || raw === "") return fallback;
  if (typeof raw !== "string") {
    throw new RequestValidationError("Language must be a string.", 400);
  }
  const code = raw.trim();
  if (!Object.prototype.hasOwnProperty.call(supported, code)) {
    throw new RequestValidationError(`Unsupported language code: ${code}`, 400);
  }
  return code;
}

export function extractOptionalApiKey(
  req: NextRequest,
  bodyApiKey: unknown
): string | null {
  const headerKey = req.headers.get("x-gemini-api-key");
  return validateOptionalApiKey(bodyApiKey ?? headerKey ?? null);
}

/**
 * Ensures JSON endpoints reject non-JSON form submissions when Content-Type is declared.
 */
export function assertJsonContentType(req: NextRequest): void {
  const ct = req.headers.get("content-type");
  if (ct && !ct.toLowerCase().includes("application/json")) {
    throw new RequestValidationError(
      "Content-Type must be application/json.",
      415
    );
  }
}

/**
 * Restricts runtime .env.local persistence to local development / localhost hosts.
 */
export function assertLocalConfigWriteAllowed(req: NextRequest): void {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_RUNTIME_ENV_WRITE !== "true"
  ) {
    const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
    const isLocalHost =
      host === "localhost" || host === "127.0.0.1" || host === "[::1]";
    if (!isLocalHost) {
      throw new RequestValidationError(
        "Server .env.local persistence is disabled for non-local production hosts.",
        403
      );
    }
  }
}

/**
 * Blocks cross-site browser requests for sensitive config mutations.
 */
export function assertSameOriginRequest(req: NextRequest): void {
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    throw new RequestValidationError("Cross-site requests are not permitted.", 403);
  }
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        throw new RequestValidationError("Origin mismatch.", 403);
      }
    } catch (err) {
      if (err instanceof RequestValidationError) throw err;
      throw new RequestValidationError("Invalid Origin header.", 403);
    }
  }
}

/**
 * Builds a consistent redacted JSON error response for API route catch blocks.
 */
export function errorResponseFromException(err: unknown): NextResponse {
  if (err instanceof RequestValidationError) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: err.status }
    );
  }
  const msg = redactSecrets(err instanceof Error ? err.message : String(err));
  return NextResponse.json({ success: false, error: msg }, { status: 500 });
}
