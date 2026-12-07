import { NextRequest, NextResponse } from "next/server";

export interface RateLimitOptions {
  namespace: string;
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

const RATE_BUCKETS = new Map<string, BucketEntry>();
const MAX_BUCKETS = 2000;

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-client";
}

/**
 * Evaluates a sliding-window rate limit per client IP and endpoint namespace.
 */
export function checkRateLimit(
  req: NextRequest,
  opts: RateLimitOptions,
  nowMs: number = Date.now()
): RateLimitResult {
  // Disable throttling in automated tests unless explicitly testing rate limits
  if (process.env.VITEST && req.headers.get("x-test-rate-limit") !== "1") {
    return {
      allowed: true,
      limit: opts.maxRequests,
      remaining: opts.maxRequests,
      retryAfterSeconds: 0,
    };
  }

  const key = `${opts.namespace}:${extractClientIp(req)}`;
  const cutoff = nowMs - opts.windowMs;

  const existing = RATE_BUCKETS.get(key);
  const recent = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (recent.length >= opts.maxRequests) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + opts.windowMs - nowMs) / 1000)
    );
    RATE_BUCKETS.set(key, { timestamps: recent });
    return {
      allowed: false,
      limit: opts.maxRequests,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(nowMs);
  if (RATE_BUCKETS.size >= MAX_BUCKETS && !RATE_BUCKETS.has(key)) {
    const oldestKey = RATE_BUCKETS.keys().next().value;
    if (oldestKey) RATE_BUCKETS.delete(oldestKey);
  }
  RATE_BUCKETS.set(key, { timestamps: recent });

  return {
    allowed: true,
    limit: opts.maxRequests,
    remaining: Math.max(0, opts.maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Returns a standardized HTTP 429 JSON response with Retry-After headers.
 */
export function rateLimitExceededResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: `Too many requests. Please wait ${result.retryAfterSeconds} second(s) and try again.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
      },
    }
  );
}

/**
 * Clears in-memory rate-limit buckets (for unit testing).
 */
export function resetRateLimitStore(): void {
  RATE_BUCKETS.clear();
}
