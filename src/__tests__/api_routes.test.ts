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

    const crossSiteReq = new NextRequest("http://localhost:3000/api/config", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
      body: JSON.stringify({ apiKey: validKey }),
    });
    expect((await postConfig(crossSiteReq)).status).toBe(403);

    const injectionReq = new NextRequest("http://localhost:3000/api/config", {
      method: "POST",
      body: JSON.stringify({ apiKey: `${validKey}\nEVIL=1` }),
    });
    expect((await postConfig(injectionReq)).status).toBe(400);
  });

  it("POST /api/simplify validates input, returns 401 without key, and 200 with key", async () => {
    const emptyReq = new NextRequest("http://localhost:3000/api/simplify", {
      method: "POST",
      body: JSON.stringify({ documentText: "" }),
    });
    expect((await postSimplify(emptyReq)).status).toBe(400);

    const noKeyReq = new NextRequest("http://localhost:3000/api/simplify", {
      method: "POST",
      body: JSON.stringify({ documentText: "Legal lease clause." }),
    });
    expect((await postSimplify(noKeyReq)).status).toBe(401);

    const okReq = new NextRequest("http://localhost:3000/api/simplify", {
      method: "POST",
      body: JSON.stringify({ documentText: "Legal lease clause.", apiKey: validKey }),
    });
    const okRes = await postSimplify(okReq);
    expect(okRes.status).toBe(200);
    expect((await okRes.json()).text).toBe("Simplified summary");
  });

  it("POST /api/qna validates query and chatHistory", async () => {
    const badHistoryReq = new NextRequest("http://localhost:3000/api/qna", {
      method: "POST",
      body: JSON.stringify({ userQuery: "Help", chatHistory: "not-an-array" }),
    });
    expect((await postQna(badHistoryReq)).status).toBe(400);

    const okReq = new NextRequest("http://localhost:3000/api/qna", {
      method: "POST",
      body: JSON.stringify({
        userQuery: "What is Section 138?",
        chatHistory: [{ role: "user", content: "Hi" }],
        apiKey: validKey,
      }),
    });
    expect((await postQna(okReq)).status).toBe(200);
  });

  it("POST /api/scenario & /api/notice validate required fields and return 200", async () => {
    const emptyScenario = new NextRequest("http://localhost:3000/api/scenario", {
      method: "POST",
      body: JSON.stringify({ problemDescription: "  " }),
    });
    expect((await postScenario(emptyScenario)).status).toBe(400);

    const okScenario = new NextRequest("http://localhost:3000/api/scenario", {
      method: "POST",
      body: JSON.stringify({ problemDescription: "Landlord withheld deposit", apiKey: validKey }),
    });
    expect((await postScenario(okScenario)).status).toBe(200);

    const emptyNotice = new NextRequest("http://localhost:3000/api/notice", {
      method: "POST",
      body: JSON.stringify({ scenarioTitle: "" }),
    });
    expect((await postNotice(emptyNotice)).status).toBe(400);

    const okNotice = new NextRequest("http://localhost:3000/api/notice", {
      method: "POST",
      body: JSON.stringify({
        scenarioTitle: "Deposit Refund",
        senderName: "Ananya",
        recipientName: "Rajesh",
        claimAmount: "₹64,000",
        factsSummary: "Vacated flat cleanly.",
        demands: "Refund within 15 days.",
        apiKey: validKey,
      }),
    });
    expect((await postNotice(okNotice)).status).toBe(200);
  });

  it("POST /api/translate & /api/tts validate language codes and return proper responses", async () => {
    const badLang = new NextRequest("http://localhost:3000/api/translate", {
      method: "POST",
      body: JSON.stringify({ text: "Hello", targetLanguage: "fr" }),
    });
    expect((await postTranslate(badLang)).status).toBe(400);

    const okTranslate = new NextRequest("http://localhost:3000/api/translate", {
      method: "POST",
      body: JSON.stringify({ text: "Notice", targetLanguage: "hi", apiKey: validKey }),
    });
    expect((await postTranslate(okTranslate)).status).toBe(200);

    const okTts = new NextRequest("http://localhost:3000/api/tts", {
      method: "POST",
      body: JSON.stringify({ text: "Read this aloud", language: "en", apiKey: validKey }),
    });
    const ttsRes = await postTts(okTts);
    expect(ttsRes.status).toBe(200);
    expect(ttsRes.headers.get("Content-Type")).toBe("audio/wav");
  });

  it("POST /api/pdf validates docType and generates a downloadable PDF", async () => {
    const badType = new NextRequest("http://localhost:3000/api/pdf", {
      method: "POST",
      body: JSON.stringify({ content: "Test", docType: "invalid" }),
    });
    expect((await postPdf(badType)).status).toBe(400);

    const okPdf = new NextRequest("http://localhost:3000/api/pdf", {
      method: "POST",
      body: JSON.stringify({
        content: "### Legal Notice\nRefund deposit under tenancy agreement.",
        title: "Deposit Summary",
        docType: "summary",
        language: "en",
        fileName: "report.pdf",
      }),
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
  });
});
