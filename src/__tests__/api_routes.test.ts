// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// Mock gemini_engine so API route tests run offline and deterministically
vi.mock("@/lib/gemini_engine", async () => {
  const actual = await vi.importActual<typeof import("@/lib/gemini_engine")>(
    "@/lib/gemini_engine"
  );
  return {
    ...actual,
    resolveApiKey: vi.fn((k?: string | null) => (k ? k.trim() : null)),
    simplifyLegalDocument: vi.fn(async (_doc: string, apiKey?: string | null) =>
      apiKey
        ? { success: true, requiresApiKey: false, text: "Simplified summary", error: null }
        : { success: false, requiresApiKey: true, text: null, error: "API key required" }
    ),
    answerLegalQuery: vi.fn(async (_q: string, _ctx: string, _hist: unknown, apiKey?: string | null) =>
      apiKey
        ? { success: true, requiresApiKey: false, answer: "Section 138 applies.", error: null }
        : { success: false, requiresApiKey: true, answer: null, error: "API key required" }
    ),
    findScenarioProcedure: vi.fn(async (_desc: string, apiKey?: string | null) =>
      apiKey
        ? { success: true, requiresApiKey: false, text: "5-step roadmap", error: null }
        : { success: false, requiresApiKey: true, text: null, error: "API key required" }
    ),
    generateLegalNotice: vi.fn(async (
      _t: string,
      _s: string,
      _r: string,
      _c: string,
      _f: string,
      _d: string,
      apiKey?: string | null
    ) =>
      apiKey
        ? { success: true, requiresApiKey: false, notice_text: "RPAD Notice", error: null }
        : { success: false, requiresApiKey: true, notice_text: null, error: "API key required" }
    ),
    translateLegalText: vi.fn(async (text: string, lang: string) => ({
      success: true,
      requiresApiKey: false,
      translated_text: `[${lang}] ${text}`,
      error: null,
    })),
    generateSpeechAudio: vi.fn(async (_text: string, _lang: string, apiKey?: string | null) =>
      apiKey
        ? { audioBuffer: Buffer.from("RIFF0000WAVEfmt "), mimeType: "audio/wav", error: null }
        : { audioBuffer: null, mimeType: "audio/wav", requiresApiKey: true, error: "Key required" }
    ),
  };
});

import { GET as getHealth } from "@/app/api/health/route";
import { GET as getPresets } from "@/app/api/presets/route";
import { GET as getConfig, POST as postConfig } from "@/app/api/config/route";
import { POST as postSimplify } from "@/app/api/simplify/route";
import { POST as postQna } from "@/app/api/qna/route";
import { POST as postScenario } from "@/app/api/scenario/route";
import { POST as postNotice } from "@/app/api/notice/route";
import { POST as postTranslate } from "@/app/api/translate/route";
import { POST as postTts } from "@/app/api/tts/route";
import { POST as postPdf } from "@/app/api/pdf/route";
import { POST as postUpload } from "@/app/api/upload/route";

describe("API Routes integration & security", () => {
  const validKey = "AIzaSyTestKey1234567890abcdefgh";

  const jsonReq = (url: string, body: unknown, extraHeaders?: Record<string, string>) =>
    new NextRequest(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...extraHeaders },
      body: JSON.stringify(body),
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/presets returns scenarios, jargon, models, languages, and disclaimer", async () => {
    const res = await getPresets();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.scenarios.length).toBeGreaterThanOrEqual(9);
    expect(data.jargon.length).toBeGreaterThanOrEqual(12);
    expect(Object.keys(data.languages)).toHaveLength(12);
  });

  it("GET /api/config returns key status and POST rejects cross-site or injection payloads", async () => {
    const getRes = await getConfig();
    expect(getRes.status).toBe(200);

    const crossSiteReq = jsonReq(
      "http://localhost:3000/api/config",
      { apiKey: validKey },
      { "sec-fetch-site": "cross-site" }
    );
    expect((await postConfig(crossSiteReq)).status).toBe(403);

    const injectionReq = jsonReq("http://localhost:3000/api/config", {
      apiKey: `${validKey}\nEVIL=1`,
    });
    expect((await postConfig(injectionReq)).status).toBe(400);
  });

  it("POST /api/simplify validates input, returns 401 without key, and 200 with key", async () => {
    const emptyReq = jsonReq("http://localhost:3000/api/simplify", {
      documentText: "",
    });
    expect((await postSimplify(emptyReq)).status).toBe(400);

    const noKeyReq = jsonReq("http://localhost:3000/api/simplify", {
      documentText: "Legal lease clause.",
    });
    expect((await postSimplify(noKeyReq)).status).toBe(401);

    const okReq = jsonReq("http://localhost:3000/api/simplify", {
      documentText: "Legal lease clause.",
      targetLanguage: "mr",
      apiKey: validKey,
    });
    const okRes = await postSimplify(okReq);
    expect(okRes.status).toBe(200);
    expect((await okRes.json()).text).toBe("Simplified summary");

    const badLangReq = jsonReq("http://localhost:3000/api/simplify", {
      documentText: "Legal lease clause.",
      targetLanguage: "xx",
      apiKey: validKey,
    });
    expect((await postSimplify(badLangReq)).status).toBe(400);
  });

  it("POST /api/qna validates query and chatHistory", async () => {
    const badHistoryReq = jsonReq("http://localhost:3000/api/qna", {
      userQuery: "Help",
      chatHistory: "not-an-array",
    });
    expect((await postQna(badHistoryReq)).status).toBe(400);

    const okReq = jsonReq("http://localhost:3000/api/qna", {
      userQuery: "What is Section 138?",
      chatHistory: [{ role: "user", content: "Hi" }],
      apiKey: validKey,
    });
    expect((await postQna(okReq)).status).toBe(200);
  });

  it("POST /api/scenario & /api/notice validate required fields and return 200", async () => {
    const emptyScenario = jsonReq("http://localhost:3000/api/scenario", {
      problemDescription: "  ",
    });
    expect((await postScenario(emptyScenario)).status).toBe(400);

    const okScenario = jsonReq("http://localhost:3000/api/scenario", {
      problemDescription: "Landlord withheld deposit",
      apiKey: validKey,
    });
    expect((await postScenario(okScenario)).status).toBe(200);

    const emptyNotice = jsonReq("http://localhost:3000/api/notice", {
      scenarioTitle: "",
    });
    expect((await postNotice(emptyNotice)).status).toBe(400);

    const okNotice = jsonReq("http://localhost:3000/api/notice", {
      scenarioTitle: "Deposit Refund",
      senderName: "Ananya",
      recipientName: "Rajesh",
      claimAmount: "₹64,000",
      factsSummary: "Vacated flat cleanly.",
      demands: "Refund within 15 days.",
      apiKey: validKey,
    });
    expect((await postNotice(okNotice)).status).toBe(200);
  });

  it("POST /api/translate & /api/tts validate language codes and return proper responses", async () => {
    const badLang = jsonReq("http://localhost:3000/api/translate", {
      text: "Hello",
      targetLanguage: "fr",
    });
    expect((await postTranslate(badLang)).status).toBe(400);

    const okTranslate = jsonReq("http://localhost:3000/api/translate", {
      text: "Notice",
      targetLanguage: "hi",
      apiKey: validKey,
    });
    expect((await postTranslate(okTranslate)).status).toBe(200);

    const okTts = jsonReq("http://localhost:3000/api/tts", {
      text: "Read this aloud",
      language: "en",
      apiKey: validKey,
    });
    const ttsRes = await postTts(okTts);
    expect(ttsRes.status).toBe(200);
    expect(ttsRes.headers.get("Content-Type")).toBe("audio/wav");
  });

  it("POST /api/pdf validates docType and generates a downloadable PDF", async () => {
    const badType = jsonReq("http://localhost:3000/api/pdf", {
      content: "Test",
      docType: "invalid",
    });
    expect((await postPdf(badType)).status).toBe(400);

    const okPdf = jsonReq("http://localhost:3000/api/pdf", {
      content: "### Legal Notice\nRefund deposit under tenancy agreement.",
      title: "Deposit Summary",
      docType: "summary",
      language: "en",
      fileName: "report.pdf",
    });
    const pdfRes = await postPdf(okPdf);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("Content-Type")).toBe("application/pdf");
    expect(pdfRes.headers.get("Content-Disposition")).toContain("report.pdf");
  });

  it("POST /api/upload validates file types and parses legal TXT uploads", async () => {
    const badFd = new FormData();
    badFd.append(
      "files",
      new File(["binary"], "malware.exe", { type: "application/x-msdownload" })
    );
    const badRes = await postUpload(
      new NextRequest("http://localhost:3000/api/upload", {
        method: "POST",
        body: badFd,
      })
    );
    expect(badRes.status).toBe(415);

    const legalTxt =
      "LEGAL DEMAND NOTICE under Section 138 of Negotiable Instruments Act regarding dishonour of cheque and breach of contract agreement.";
    const okFd = new FormData();
    okFd.append(
      "files",
      new File([legalTxt], "legal_notice.txt", { type: "text/plain" })
    );
    const okRes = await postUpload(
      new NextRequest("http://localhost:3000/api/upload", {
        method: "POST",
        body: okFd,
      })
    );
    expect(okRes.status).toBe(200);
    const json = await okRes.json();
    expect(json.validation.status).toBe("valid");
    expect(json.type).toBe("txt");

    // Reject spoofed PDF with executable MZ header
    const spoofedPdfFd = new FormData();
    spoofedPdfFd.append(
      "files",
      new File([Buffer.from("MZ\x90\x00fake")], "fake.pdf", {
        type: "application/pdf",
      })
    );
    const spoofRes = await postUpload(
      new NextRequest("http://localhost:3000/api/upload", {
        method: "POST",
        body: spoofedPdfFd,
      })
    );
    expect(spoofRes.status).toBe(415);
  });

  it("GET /api/health returns service ok and JSON endpoints reject non-JSON Content-Type", async () => {
    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    expect((await healthRes.json()).status).toBe("ok");

    const badCtReq = new NextRequest("http://localhost:3000/api/simplify", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ documentText: "test" }),
    });
    expect((await postSimplify(badCtReq)).status).toBe(415);

    // Supports x-gemini-api-key header cleanly
    const headerKeyReq = new NextRequest("http://localhost:3000/api/simplify", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-gemini-api-key": validKey,
      },
      body: JSON.stringify({ documentText: "Legal lease clause." }),
    });
    expect((await postSimplify(headerKeyReq)).status).toBe(200);
  });
});
