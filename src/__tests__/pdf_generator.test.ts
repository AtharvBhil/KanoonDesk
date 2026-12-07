// @vitest-environment node
import { describe, expect, it } from "vitest";
import { generatePdf } from "@/lib/pdf_generator";

describe("generatePdf", () => {
  it("generates a valid English A4 PDF with markdown tables, checklists, and disclaimer", async () => {
    const md = [
      "### 📌 1. Quick Snapshot",
      "| Detail | What Your Document Says |",
      "| :--- | :--- |",
      "| **Dispute Reason** | Security Deposit Refund ₹64,000 |",
      "---",
      "- [x] Gather signed rental agreement",
      "- First bullet point with **bold** and `code`",
      "1. Numbered compliance step",
      "> Important warning blockquote",
    ].join("\n");

    const buf = await generatePdf(md, "Security Deposit Report", "summary", "en");
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.length).toBeGreaterThan(1500);
    expect(buf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });

  it("generates valid PDFs for Indic (Devanagari) and Urdu scripts using embedded Noto fonts", async () => {
    const hindiMd = "### सारांश\nकिरायेदार को **सुरक्षा जमा ₹64,000** वापस मिलनी चाहिए।";
    const hiBuf = await generatePdf(hindiMd, "कानूनी रिपोर्ट", "notice", "hi");
    expect(hiBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(hiBuf.length).toBeGreaterThan(5000);

    const urduMd = "### خلاصہ\nکرایہ دار کو رقم واپس ملنی چاہیے۔";
    const urBuf = await generatePdf(urduMd, "قانونی نوٹس", "scenario", "ur");
    expect(urBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(urBuf.length).toBeGreaterThan(5000);
  });
});
