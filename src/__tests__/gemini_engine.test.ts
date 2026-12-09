// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { generateContentMock, extractTextMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
  extractTextMock: vi.fn(),
}));

vi.mock("@google/genai", () => {
  return {
    ThinkingLevel: { LOW: "LOW" },
    GoogleGenAI: class MockGoogleGenAI {
      models = {
        generateContent: generateContentMock,
      };
    },
  };
});

vi.mock("unpdf", () => ({
  extractText: extractTextMock,
}));

import {
  answerLegalQuery,
  clearGeminiCaches,
  extractTextFromImage,
  extractTextFromImages,
  extractTextFromPdf,
  findScenarioProcedure,
  generateLegalNotice,
  generateSpeechAudio,
  resolveApiKey,
  simplifyLegalDocument,
  translateLegalText,
} from "@/lib/gemini_engine";

describe("gemini_engine", () => {
  const validKey = "AIzaSyTestEngineKey1234567890abcdef";

  beforeEach(() => {
    clearGeminiCaches();
    generateContentMock.mockReset();
    extractTextMock.mockReset();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
  });

  it("resolves API keys with user override priority", () => {
    process.env.GOOGLE_API_KEY = "AIzaGoogleFallback1234567890abcdef";
    expect(resolveApiKey(null)).toBe("AIzaGoogleFallback1234567890abcdef");
    process.env.GEMINI_API_KEY = "AIzaEnvPrimaryKey1234567890abcdef";
    expect(resolveApiKey(null)).toBe("AIzaEnvPrimaryKey1234567890abcdef");
    expect(resolveApiKey(`  ${validKey}  `)).toBe(validKey);
  });

  it("extracts paginated text from PDFs and handles parser errors cleanly", async () => {
    extractTextMock.mockResolvedValueOnce({
      text: ["Page one clause", "", "Page three clause"],
      totalPages: 3,
    });
    const ok = await extractTextFromPdf(Buffer.from("%PDF-1.4"));
    expect(ok.pages).toBe(3);
    expect(ok.text).toContain("--- PAGE 1 ---");
    expect(ok.text).toContain("--- PAGE 3 ---");

    extractTextMock.mockRejectedValueOnce(new Error("Corrupt xref"));
    const fail = await extractTextFromPdf(Buffer.from("bad"));
    expect(fail.pages).toBe(0);
    expect(fail.text).toContain("Error extracting PDF: Corrupt xref");
  });

  it("handles fallback on 429, immediate fail on invalid key, and response caching", async () => {
    // 1. 429 on first model falls back to second model and caches result
    generateContentMock
      .mockRejectedValueOnce(new Error("429 RESOURCE_EXHAUSTED"))
      .mockResolvedValueOnce({ text: "Simplified output" });

    const first = await simplifyLegalDocument("Tenant security deposit notice", validKey);
    expect(first.success).toBe(true);
    expect(first.text).toBe("Simplified output");
    expect(generateContentMock).toHaveBeenCalledTimes(2);

    // Second identical call should hit cache (no extra API call)
    const cached = await simplifyLegalDocument("Tenant security deposit notice", validKey);
    expect(cached.success).toBe(true);
    expect(cached.text).toBe("Simplified output");
    expect(generateContentMock).toHaveBeenCalledTimes(2);

    // 2. Invalid key returns requiresApiKey: true without trying all fallbacks
    generateContentMock.mockRejectedValueOnce(
      new Error(`API_KEY_INVALID for key ${validKey}`)
    );
    const badKeyRes = await answerLegalQuery(
      "What section applies?",
      "Lease text",
      [{ role: "user", content: "Prior question" }],
      validKey
    );
    expect(badKeyRes.success).toBe(false);
    expect(badKeyRes.requiresApiKey).toBe(true);
    expect(badKeyRes.error).not.toContain(validKey);
  });

  it("runs scenario, notice, and translation flows with English passthrough & caching", async () => {
    // English translation is instant passthrough
    const enPass = await translateLegalText("Section 138", "en", validKey);
    expect(enPass.translated_text).toBe("Section 138");
    expect(generateContentMock).not.toHaveBeenCalled();

    generateContentMock.mockResolvedValueOnce({ text: "Roadmap 1-5" });
    const scenario = await findScenarioProcedure("RERA delay", validKey);
    expect(scenario.text).toBe("Roadmap 1-5");

    generateContentMock.mockResolvedValueOnce({ text: "RPAD Notice Draft" });
    const notice = await generateLegalNotice(
      "Deposit",
      "Ananya",
      "Rajesh",
      "₹64,000",
      "Vacated",
      "Refund",
      validKey
    );
    expect(notice.notice_text).toBe("RPAD Notice Draft");

    generateContentMock.mockResolvedValueOnce({ text: "अनुवादित पाठ" });
    const hi = await translateLegalText("Legal Text", "hi", validKey);
    expect(hi.translated_text).toBe("अनुवादित पाठ");

    // Selected output language flows & language-keyed caching
    generateContentMock.mockResolvedValueOnce({ text: "मराठी सारांश" });
    const mrSimplify = await simplifyLegalDocument(
      "Tenant security deposit notice",
      validKey,
      undefined,
      "mr"
    );
    expect(mrSimplify.text).toBe("मराठी सारांश");
    expect(generateContentMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contents: expect.stringContaining("Marathi"),
      })
    );

    generateContentMock.mockResolvedValueOnce({ text: "मराठी उत्तर" });
    const mrQna = await answerLegalQuery(
      "Maza deposit kadhi milnar?",
      "Lease clause",
      [],
      validKey,
      undefined,
      "mr"
    );
    expect(mrQna.answer).toBe("मराठी उत्तर");
    expect(generateContentMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contents: expect.stringContaining("Maza deposit kadhi milnar?"),
      })
    );
  });

  it("performs single and multi-page image OCR and handles EMPTY_OR_UNREADABLE", async () => {
    const noKey = await extractTextFromImage(Buffer.from("img"), "image/jpeg", null);
    expect(noKey.requiresApiKey).toBe(true);

    generateContentMock.mockResolvedValueOnce({ text: "EMPTY_OR_UNREADABLE" });
    const blank = await extractTextFromImage(Buffer.from("img"), "image/png", validKey);
    expect(blank.text).toBe("");
    expect(blank.error).toBeNull();

    generateContentMock.mockResolvedValueOnce({ text: "--- PAGE 1 ---\nClause 1" });
    const multi = await extractTextFromImages(
      [
        { buffer: Buffer.from("p1"), mimeType: "image/jpeg", fileName: "p1.jpg" },
        { buffer: Buffer.from("p2"), mimeType: "image/jpeg", fileName: "p2.jpg" },
      ],
      validKey
    );
    expect(multi.text).toContain("Clause 1");
  });

  it("wraps PCM audio into playable WAV and caches TTS chunks", async () => {
    const pcmPayload = Buffer.from([1, 2, 3, 4]).toString("base64");
    generateContentMock
      .mockRejectedValueOnce(new Error("400 INVALID_ARGUMENT languageCode"))
      .mockResolvedValueOnce({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/L16;rate=24000",
                    data: pcmPayload,
                  },
                },
              ],
            },
          },
        ],
      });

    const audio1 = await generateSpeechAudio("Namaste citizen", "hi", validKey);
    expect(audio1.error).toBeNull();
    expect(audio1.mimeType).toBe("audio/wav");
    expect(audio1.audioBuffer?.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(audio1.audioBuffer?.subarray(8, 12).toString("ascii")).toBe("WAVE");

    // Cache hit avoids second TTS call
    const audio2 = await generateSpeechAudio("Namaste citizen", "hi", validKey);
    expect(audio2.audioBuffer).toEqual(audio1.audioBuffer);
    expect(generateContentMock).toHaveBeenCalledTimes(2);
  });
});
