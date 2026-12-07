import { describe, expect, it } from "vitest";
import {
  APP_LANGUAGE_CODES,
  isValidAppLanguage,
  loadUiTranslations,
} from "@/lib/i18n";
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
