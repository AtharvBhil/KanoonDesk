import { describe, expect, it } from "vitest";
import { validateLegalDocument } from "@/lib/document_validator";

describe("validateLegalDocument", () => {
  it("flags empty or too-short text as empty", () => {
    const emptyRes = validateLegalDocument("", "blank.pdf");
    expect(emptyRes.status).toBe("empty");
    expect(emptyRes.isValidLegal).toBe(false);
    expect(emptyRes.wordCount).toBe(0);

    const shortRes = validateLegalDocument("Only four words here", "tiny.txt");
    expect(shortRes.status).toBe("empty");
    expect(shortRes.isValidLegal).toBe(false);
    expect(shortRes.wordCount).toBe(4);

    const pdfErrRes = validateLegalDocument(
      "Error extracting PDF: corrupted header bytes in uploaded document",
      "bad.pdf"
    );
    expect(pdfErrRes.status).toBe("empty");
    expect(pdfErrRes.isValidLegal).toBe(false);
  });

  it("flags non-legal documents like recipes as unrelated", () => {
    const recipe =
      "Preheat the oven to 180 degrees Celsius. Mix two cups of flour, sugar, butter, and vanilla extract in a large bowl until smooth and bake for thirty minutes.";
    const res = validateLegalDocument(recipe, "cake_recipe.txt");
    expect(res.status).toBe("unrelated");
    expect(res.isValidLegal).toBe(false);
    expect(res.wordCount).toBeGreaterThan(15);
  });

  it("accepts documents with two or more core legal terms", () => {
    const notice =
      "LEGAL NOTICE under Section 138 of the Negotiable Instruments Act. The tenant failed to pay the security deposit refund pursuant to the lease agreement.";
    const res = validateLegalDocument(notice, "demand_notice.pdf");
    expect(res.status).toBe("valid");
    expect(res.isValidLegal).toBe(true);
    expect(res.matchedTerms.length).toBeGreaterThanOrEqual(2);
    expect(res.matchedTerms.length).toBeLessThanOrEqual(8);
  });

  it("accepts documents with one core legal term and two dispute evidence terms", () => {
    const dispute =
      "Customer dispute regarding invoice number 4451 and UPI bank transaction UTR 998123 for defective laptop warranty replacement.";
    const res = validateLegalDocument(dispute, "order_dispute.txt");
    expect(res.status).toBe("valid");
    expect(res.isValidLegal).toBe(true);
  });
});
