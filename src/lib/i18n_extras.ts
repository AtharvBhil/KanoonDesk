import type { AppLanguage } from "./i18n";
import {
  CITIZEN_SCENARIOS,
  LEGAL_JARGON_DICT,
  type CitizenScenario,
  type JargonEntry,
} from "./legal_knowledge";
import { getNoticeDefaults, type NoticeDefaults } from "./notice_defaults";

export interface LocalizedScenarioText {
  title: string;
  category: string;
  description: string;
}

export interface LocalizedExtras {
  glossary: {
    buttonLabel: string;
    panelTitle: string;
    panelSubtitle: string;
    searchPlaceholder: string;
    searchAriaLabel: string;
    exampleLabel: string;
    entries: Record<string, JargonEntry>;
  };
  scenarios: Record<string, LocalizedScenarioText>;
  noticeDefaults: {
    sender: string;
    recipient: string;
    byScenario: Record<string, NoticeDefaults>;
  };
  ui: {
    skipToContent: string;
    tablistAria: string;
    appLanguageAria: string;
    showKeyAria: string;
    hideKeyAria: string;
    translateSelectAria: string;
    cameraPreviewAria: string;
    emptyDocTitle: string;
    emptyNoTextMsg: (fileName: string) => string;
    emptyTooShortMsg: (fileName: string, words: number) => string;
    unrelatedDocTitle: string;
    unrelatedDocMsg: (fileName: string, words: number) => string;
    timeoutError: string;
    docTimeoutError: string;
    networkError: string;
    simplifyFailed: string;
    translateFailed: string;
    qnaFailed: string;
    scenarioFailed: string;
    noticeFailed: string;
    audioFallbackError: string;
    errorBoundaryTitle: string;
    errorBoundaryBody: string;
    errorBoundaryReload: string;
    pdfConsultationTitle: string;
    pdfRoadmapTitle: string;
    pdfNoticeTitlePrefix: string;
  };
}

const EN_SCENARIOS: Record<string, LocalizedScenarioText> = Object.fromEntries(
  CITIZEN_SCENARIOS.map((s: CitizenScenario) => [
    s.id,
    { title: s.title, category: s.category, description: s.description },
  ])
);

const EN_JARGON: Record<string, JargonEntry> = Object.fromEntries(
  LEGAL_JARGON_DICT.map((j) => [j.term, j])
);

const EN_NOTICE_BY_SCENARIO: Record<string, NoticeDefaults> = Object.fromEntries(
  CITIZEN_SCENARIOS.map((s) => [s.id, getNoticeDefaults(s.id)])
);

export const EN_LOCALIZED_EXTRAS: LocalizedExtras = {
  glossary: {
    buttonLabel: "Plain-English Legal Glossary",
    panelTitle: "Common Legal Words Explained Simply",
    panelSubtitle:
      "Everyday meanings and Indian legal examples for terms found in notices and contracts.",
    searchPlaceholder: "Search terms (e.g. Indemnity)...",
    searchAriaLabel: "Filter legal glossary terms",
    exampleLabel: "Example:",
    entries: EN_JARGON,
  },
  scenarios: EN_SCENARIOS,
  noticeDefaults: {
    sender: "Ms. Ananya Sharma, Flat 101, Sunshine Heights, Bengaluru",
    recipient: "Mr. Rajesh Kumar, B-402, Green Acres, Sector 62, Noida, UP",
    byScenario: EN_NOTICE_BY_SCENARIO,
  },
  ui: {
    skipToContent: "Skip to main content",
    tablistAria: "Legal assistance tools",
    appLanguageAria: "App language",
    showKeyAria: "Show API key",
    hideKeyAria: "Hide API key",
    translateSelectAria: "Target language for translation",
    cameraPreviewAria: "Live camera preview for scanning document pages",
    emptyDocTitle: "Empty or Unreadable Document",
    emptyNoTextMsg: (fileName) =>
      `No readable text could be extracted from "${fileName}". Please upload a non-empty PDF/TXT file (scanned image-only PDFs require camera/photo OCR) or paste your legal clauses directly.`,
    emptyTooShortMsg: (fileName, words) =>
      `"${fileName}" contains only ${words} word(s) and does not have enough text for legal analysis. Please upload a complete legal notice, agreement, or dispute document.`,
    unrelatedDocTitle: "Uploaded Document Is Not Related to Legal Notices or Disputes",
    unrelatedDocMsg: (fileName, words) =>
      `"${fileName}" (${words.toLocaleString()} words) does not appear to be a legal notice, contract, statutory act, or dispute document. KanoonDesk is built specifically for legal and dispute matters — please upload a relevant legal document or proceed only if you are sure.`,
    timeoutError:
      "Request timed out after 3 minutes due to high Gemini server load. Please try again.",
    docTimeoutError:
      "Document reading timed out after 90 seconds. Please try again with clearer or fewer pages.",
    networkError: "Network error. Please check your connection and try again.",
    simplifyFailed: "Failed to simplify document.",
    translateFailed: "Translation failed.",
    qnaFailed: "Failed to get answer from Gemini API.",
    scenarioFailed: "Failed to generate procedure roadmap.",
    noticeFailed: "Failed to generate legal notice.",
    audioFallbackError:
      "Could not play audio. Please check your Gemini API key or internet connection.",
    errorBoundaryTitle: "Something went wrong displaying this section",
    errorBoundaryBody:
      "Please reset this panel to continue working with your document.",
    errorBoundaryReload: "Reload Panel",
    pdfConsultationTitle: "Legal Consultation Record",
    pdfRoadmapTitle: "Citizen Procedure Roadmap",
    pdfNoticeTitlePrefix: "Legal Notice",
  },
};

const EXTRAS_CACHE = new Map<AppLanguage, LocalizedExtras>([
  ["en", EN_LOCALIZED_EXTRAS],
]);

export function getSyncLocalizedExtras(lang: AppLanguage): LocalizedExtras {
  return EXTRAS_CACHE.get(lang) ?? EN_LOCALIZED_EXTRAS;
}

export async function loadLocalizedExtras(
  lang: AppLanguage
): Promise<LocalizedExtras> {
  const cached = EXTRAS_CACHE.get(lang);
  if (cached) return cached;

  const { INDIC_LOCALIZED_EXTRAS } = await import("./i18n_extras_indic");
  for (const [code, data] of Object.entries(INDIC_LOCALIZED_EXTRAS)) {
    EXTRAS_CACHE.set(code as AppLanguage, data);
  }
  return EXTRAS_CACHE.get(lang) ?? EN_LOCALIZED_EXTRAS;
}
