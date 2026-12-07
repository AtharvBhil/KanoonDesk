import { describe, expect, it } from "vitest";
import { redactSecrets, stripDecorativeEmoji } from "@/lib/text_utils";
import {
  prepareTextForSpeech,
  splitTextIntoSpeechChunks,
} from "@/lib/speech_utils";

describe("text_utils", () => {
  it("strips emojis and decorative bullets cleanly", () => {
    const cleaned = stripDecorativeEmoji("⚖️ Legal Notice • Section 138 📌", "-");
    expect(cleaned).toBe("Legal Notice - Section 138");
  });

  it("redacts embedded Google API keys from error messages", () => {
    const raw =
      "Request failed with key AIzaSyD1234567890abcdefghijklmnopqr in URL";
    const redacted = redactSecrets(raw);
    expect(redacted).not.toContain("AIzaSyD1234567890abcdefghijklmnopqr");
    expect(redacted).toContain("AIza***REDACTED***");
  });
});

describe("speech_utils", () => {
  it("converts markdown tables, headings, links, and bullets into spoken sentences", () => {
    const md = [
      "### 📌 1. Quick Snapshot",
      "| Detail | What Your Document Says |",
      "| :--- | :--- |",
      "| **Claim Amount** | ₹64,000 |",
      "- [x] Keep [e-Daakhil](https://edaakhil.nic.in) receipt safe",
      "> ⚠️ Important notice deadline",
      "---",
    ].join("\n");

    const spoken = prepareTextForSpeech(md);
    expect(spoken).toContain("1. Quick Snapshot.");
    expect(spoken).not.toContain("What Your Document Says");
    expect(spoken).toContain("Claim Amount: ₹64,000.");
    expect(spoken).toContain("Keep e-Daakhil receipt safe.");
    expect(spoken).not.toContain("https://");
    expect(spoken).toContain("Important notice deadline.");
  });

  it("splits long text into bounded chunks at sentence/word boundaries", () => {
    const sentence = "The tenant must receive the deposit within fifteen days. ";
    const text = sentence.repeat(30).trim();
    const chunks = splitTextIntoSpeechChunks(text, 300);
    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(300);
    }

    const giantWordLessSentence = "word ".repeat(200).trim();
    const fallbackChunks = splitTextIntoSpeechChunks(giantWordLessSentence, 200);
    expect(fallbackChunks.length).toBeGreaterThan(3);
    for (const chunk of fallbackChunks) {
      expect(chunk.length).toBeLessThanOrEqual(200);
    }
  });
});
