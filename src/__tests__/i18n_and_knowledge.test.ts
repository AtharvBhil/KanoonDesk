import { describe, expect, it } from "vitest";
import {
  APP_LANGUAGE_CODES,
  isValidAppLanguage,
  loadUiTranslations,
} from "@/lib/i18n";
import { loadLocalizedExtras } from "@/lib/i18n_extras";
import {
  CITIZEN_SCENARIOS,
  LEGAL_DISCLAIMER_TEXT,
  LEGAL_JARGON_DICT,
  SUPPORTED_LANGUAGES,
} from "@/lib/legal_knowledge";

describe("i18n and statutory legal knowledge", () => {
  it("loads complete UI translation strings for all 12 supported languages", async () => {
    expect(APP_LANGUAGE_CODES).toHaveLength(12);
    for (const code of APP_LANGUAGE_CODES) {
      expect(isValidAppLanguage(code)).toBe(true);
      expect(SUPPORTED_LANGUAGES[code]).toBeTruthy();
      const strings = await loadUiTranslations(code);
      expect(strings.hero.headlineLine1).toBeTruthy();
      expect(strings.simplifier.simplifyBtn).toBeTruthy();
      expect(strings.qna.starterQuestions.length).toBe(4);
      expect(strings.footer.disclaimer).toBeTruthy();
      expect(strings.workspace.extractedFromPdf(120, 2, "doc.pdf")).toContain("doc.pdf");
      expect(strings.workspace.loadedFromTxt(40, "doc.txt")).toContain("doc.txt");
      expect(strings.workspace.loadedFromImage(50, "p1.jpg")).toContain("p1.jpg");
      expect(strings.workspace.loadedFromMultipleImages(90, 3)).toBeTruthy();
      expect(strings.workspace.uploadPagesBtn(2)).toBeTruthy();
      expect(strings.workspace.pagesCapturedLabel(2)).toBeTruthy();
      expect(strings.simplifier.unrelatedBanner("note.txt")).toContain("note.txt");
      expect(strings.simplifier.translatedTitle("Hindi")).toContain("Hindi");
      expect(strings.simplifier.downloadTranslatedPdf("Hindi")).toContain("Hindi");
      expect(strings.qna.translationLabel("Hindi")).toContain("Hindi");
      expect(strings.qna.initialGreetingWithDoc("lease.pdf", "Disclaimer")).toContain("lease.pdf");
      expect(strings.qna.initialGreetingNoDoc("Disclaimer")).toContain("Disclaimer");
      expect(strings.scenario.translatedTitle("Hindi")).toContain("Hindi");
      expect(strings.scenario.downloadTranslatedPdf("Hindi")).toContain("Hindi");
      expect(strings.notice.translatedTitle("Hindi")).toContain("Hindi");
      expect(strings.notice.downloadTranslatedPdf("Hindi")).toContain("Hindi");
      expect(strings.tts.playingStatus(1, 3, "Hindi")).toContain("Hindi");

      const extras = await loadLocalizedExtras(code);
      expect(extras.glossary.buttonLabel).toBeTruthy();
      expect(Object.keys(extras.glossary.entries)).toHaveLength(
        LEGAL_JARGON_DICT.length
      );
      expect(Object.keys(extras.scenarios)).toHaveLength(
        CITIZEN_SCENARIOS.length
      );
      expect(extras.noticeDefaults.sender).toBeTruthy();
      expect(extras.ui.emptyNoTextMsg("a.pdf")).toContain("a.pdf");
      expect(extras.ui.unrelatedDocMsg("b.txt", 12)).toContain("b.txt");
    }
    expect(isValidAppLanguage("zz")).toBe(false);
  });

  it("includes comprehensive Indian statutory scenarios and jargon definitions", () => {
    const ids = CITIZEN_SCENARIOS.map((s) => s.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "deposit_refund",
        "consumer_defective_goods",
        "delayed_rti",
        "cyber_financial_fraud",
        "cheque_bounce",
        "builder_rera_delay",
        "posh_workplace_harassment",
        "motor_accident_claim",
        "domestic_violence_protection",
      ])
    );

    for (const scenario of CITIZEN_SCENARIOS) {
      expect(scenario.relevant_acts.length).toBeGreaterThan(0);
      expect(scenario.key_sections.length).toBeGreaterThan(0);
      expect(scenario.step_by_step_procedure.length).toBeGreaterThan(0);
    }

    expect(LEGAL_JARGON_DICT.length).toBeGreaterThanOrEqual(12);
    expect(LEGAL_DISCLAIMER_TEXT).toContain("licensed advocate");
  });
});
