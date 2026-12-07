// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  checkRateLimit,
  rateLimitExceededResponse,
  resetRateLimitStore,
} from "@/lib/rate_limit";
import { buildCacheKey, TtlLruCache } from "@/lib/response_cache";
import { verifyFileMagicBytes } from "@/lib/file_signatures";
import { getNoticeDefaults } from "@/lib/notice_defaults";

describe("rate_limit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within window and returns 429 with Retry-After once exceeded", async () => {
    const req = new NextRequest("http://localhost:3000/api/simplify", {
      method: "POST",
      headers: {
        "x-forwarded-for": "203.0.113.9",
        "x-test-rate-limit": "1",
      },
    });

    const r1 = checkRateLimit(req, { namespace: "test", maxRequests: 2, windowMs: 10_000 }, 1000);
    const r2 = checkRateLimit(req, { namespace: "test", maxRequests: 2, windowMs: 10_000 }, 2000);
    const r3 = checkRateLimit(req, { namespace: "test", maxRequests: 2, windowMs: 10_000 }, 3000);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    const res = rateLimitExceededResponse(r3);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();

    // Window slides past oldest timestamp (1000 + 10_000 = 11_000)
    const r4 = checkRateLimit(req, { namespace: "test", maxRequests: 2, windowMs: 10_000 }, 11_500);
    expect(r4.allowed).toBe(true);
  });
});

describe("response_cache", () => {
  it("enforces TTL expiration and LRU eviction", () => {
    const cache = new TtlLruCache<string>(2, 1000);
    cache.set("a", "1", 0);
    cache.set("b", "2", 0);
    // Touch 'a' so 'b' is least recently used
    expect(cache.get("a", 100)).toBe("1");
    cache.set("c", "3", 100);
    expect(cache.get("b", 100)).toBeUndefined();
    expect(cache.get("a", 100)).toBe("1");
    // Expired after TTL
    expect(cache.get("a", 2000)).toBeUndefined();

    expect(buildCacheKey("simplify", "model", "text")).toHaveLength(64);
  });
});

describe("file_signatures", () => {
  it("verifies authentic PDF, PNG, JPEG, WEBP, and TXT signatures and blocks spoofed binaries", () => {
    expect(verifyFileMagicBytes(Buffer.from("%PDF-1.7\n..."), "pdf")).toBe(true);
    expect(verifyFileMagicBytes(Buffer.from("MZ\x90\x00exe"), "pdf")).toBe(false);

    expect(verifyFileMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d]), "image")).toBe(true);
    expect(verifyFileMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "image")).toBe(true);
    expect(verifyFileMagicBytes(Buffer.from("RIFF1234WEBP"), "image")).toBe(true);
    expect(verifyFileMagicBytes(Buffer.from("<html><script>"), "image")).toBe(false);

    expect(verifyFileMagicBytes(Buffer.from("Legal notice text"), "txt")).toBe(true);
    expect(verifyFileMagicBytes(Buffer.from("MZbinary"), "txt")).toBe(false);
    expect(verifyFileMagicBytes(Buffer.from([0x7f, 0x45, 0x4c, 0x46]), "txt")).toBe(false);
    expect(verifyFileMagicBytes(Buffer.from("bad\x00null"), "txt")).toBe(false);
  });
});

describe("notice_defaults", () => {
  it("returns scenario-specific defaults and tenancy fallback", () => {
    expect(getNoticeDefaults("consumer_defective_goods").amount).toBe("₹45,000");
    expect(getNoticeDefaults("cheque_bounce").matter).toContain("Section 138");
    expect(getNoticeDefaults("builder_rera_delay").matter).toContain("RERA");
    expect(getNoticeDefaults("cyber_financial_fraud").amount).toBe("₹50,000");
    expect(getNoticeDefaults("unknown_id").amount).toBe("₹64,000");
  });
});
