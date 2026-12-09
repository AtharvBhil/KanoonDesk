"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Loader2,
  Sparkles,
  Download,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import ApiErrorBanner from "./ApiErrorBanner";
import ReadAloudButton from "./ReadAloudButton";
import LanguageTranslateBar from "./LanguageTranslateBar";
import type { AppLanguage, UIStrings } from "@/lib/i18n";
import {
  EN_LOCALIZED_EXTRAS,
  type LocalizedExtras,
} from "@/lib/i18n_extras";
import { stripDecorativeEmoji } from "@/lib/text_utils";

interface SimplifierTabProps {
  activeDocTitle: string;
  activeDocUnrelated?: boolean;
  wordCount: number;
  selectedLanguage: AppLanguage;
  languages: Record<string, string>;
  userApiKey: string;
  t: UIStrings["simplifier"];
  tTts: UIStrings["tts"];
  tErrors: UIStrings["errors"];
  uiExtra?: LocalizedExtras["ui"];
  simplificationText: string | null;
  simplificationLang?: AppLanguage;
  translatedSimplification: { lang: AppLanguage; text: string } | null;
  simplifyLoading: boolean;
  translateLoading: boolean;
  pdfDownloadingKey: string | null;
  apiError: { message: string; requiresApiKey?: boolean } | null;
  onDismissError: () => void;
  onReportError: (err: { message: string; requiresApiKey?: boolean }) => void;
  onOpenSettings: () => void;
  onSimplify: () => void;
  onTranslate: (targetLang: AppLanguage) => void;
  onDownloadPdf: (
    key: string,
    content: string,
    title: string,
    docType: "summary",
    language: string,
    fileName: string
  ) => void;
}

function cleanInlineMd(raw: string): string {
  return stripDecorativeEmoji(raw)
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function truncateCleanly(text: string, maxLen: number = 110): string {
  if (text.length <= maxLen) return text;
  const cut = text.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

/**
 * Derives the PDF heading strictly from the extracted dispute reason / matter
 * inside the simplified summary (never the uploaded file or camera image name).
 */
export function extractDisputeHeading(
  markdown: string,
  fallbackMarkdown?: string | null
): string {
  const tryExtract = (src: string): string | null => {
    const lines = src.split(/\r?\n/);
    const tableRows: { label: string; value: string }[] = [];

    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith("|") || !line.includes("|")) continue;
      if (/^\|[\s:-]+(\|[\s:-]+)+\|?$/.test(line)) continue;
      const cells = line
        .split("|")
        .map((c) => cleanInlineMd(c))
        .filter(Boolean);
      if (cells.length < 2) continue;
      const c0Lower = cells[0].toLowerCase();
      if (
        (c0Lower === "detail" || c0Lower.includes("detail")) &&
        cells[1].toLowerCase().includes("document")
      ) {
        continue;
      }
      tableRows.push({ label: cells[0], value: cells.slice(1).join(" - ") });
    }

    const isMissingValue = (val: string) =>
      !val ||
      /not mentioned in this document|no amount mentioned|उल्लेख नहीं|नहीं बताया गया|नमूद नाही|उल्लेख नाही|ઉલ્લેખ નથી|উল্লেখ নেই|குறிப்பிடப்படவில்லை|పేర్కొనబడలేదు|ಉಲ್ಲೇಖಿಸಿಲ್ಲ|പരാമർശിച്ചിട്ടില്ല|ਜ਼ਿਕਰ ਨਹੀਂ|ଉଲ୍ଲେଖ ନାହିଁ|ذکر نہیں/i.test(
        val
      );

    // 1. Prefer dedicated Dispute Reason / Main Subject row across English & Indic languages
    const disputeRow = tableRows.find(
      (r) =>
        /dispute|reason|main subject|main matter|विवाद|वादाचे|कारण|प्रकरण|मुख्य विषय|મુદ્દો|কারণ|காரணம்|కారణం|ಕಾರಣ|കാരണം|ਕਾਰਨ|କାରଣ|وجہ/i.test(
          r.label
        ) && !isMissingValue(r.value)
    );
    if (disputeRow) {
      return truncateCleanly(disputeRow.value, 110);
    }

    // 2. Fallback to Section 2 ("Why Was This Sent?") first clear sentence
    const sec2Idx = lines.findIndex((l) =>
      /^#{1,4}\s*.*2\./.test(cleanInlineMd(l))
    );
    if (sec2Idx >= 0) {
      for (let i = sec2Idx + 1; i < lines.length; i++) {
        const cleaned = cleanInlineMd(lines[i]);
        if (!cleaned) continue;
        if (/^---+$/.test(cleaned) || /^#{1,4}\s/.test(lines[i].trim())) break;
        const firstSentence = cleaned.split(/(?<=[.!?।۔])\s+/)[0] || cleaned;
        if (firstSentence.length >= 12) {
          return truncateCleanly(firstSentence.replace(/[.!?।۔]+$/, ""), 110);
        }
      }
    }

    // 3. Fallback to first Snapshot row ("What Kind of Paper Is This?")
    if (tableRows.length > 0 && !isMissingValue(tableRows[0].value)) {
      return truncateCleanly(tableRows[0].value, 110);
    }

    return null;
  };

  return (
    tryExtract(markdown) ||
    (fallbackMarkdown ? tryExtract(fallbackMarkdown) : null) ||
    "Legal Document Dispute Summary"
  );
}

export function buildSafePdfSlug(heading: string, suffix: string = ""): string {
  const ascii = heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  const base = ascii || "kanoondesk_summary";
  return `${base}${suffix ? `_${suffix}` : ""}.pdf`;
}

export default function SimplifierTab({
  activeDocTitle,
  activeDocUnrelated = false,
  wordCount,
  selectedLanguage,
  languages,
  userApiKey,
  t,
  tTts,
  tErrors,
  uiExtra = EN_LOCALIZED_EXTRAS.ui,
  simplificationText,
  simplificationLang = selectedLanguage,
  translatedSimplification,
  simplifyLoading,
  translateLoading,
  pdfDownloadingKey,
  apiError,
  onDismissError,
  onReportError,
  onOpenSettings,
  onSimplify,
  onTranslate,
  onDownloadPdf,
}: SimplifierTabProps) {
  const [targetLang, setTargetLang] = useState<AppLanguage>(
    selectedLanguage === "en" ? "hi" : "en"
  );
  const translatedSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTargetLang(selectedLanguage === "en" ? "hi" : "en");
  }, [selectedLanguage]);

  useEffect(() => {
    if (translatedSimplification) {
      translatedSectionRef.current?.scrollIntoView?.({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [translatedSimplification]);

  const translatedLangLabel = translatedSimplification
    ? (languages[translatedSimplification.lang] ?? translatedSimplification.lang)
    : "";

  return (
    <section className="paper-card rounded-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE8E1] pb-5">
        <div>
          <div className="font-mono-label text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase">
            {t.eyebrow}
          </div>
          <h2 className="font-serif-display mt-1 text-2xl font-semibold text-[#141923]">
            {t.title}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#374151]">
            {t.description}
          </p>
        </div>

        <button
          type="button"
          onClick={onSimplify}
          aria-busy={simplifyLoading}
          disabled={simplifyLoading || !activeDocTitle}
          className="btn-navy inline-flex h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-medium cursor-pointer"
        >
          {simplifyLoading ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles size={15} aria-hidden="true" />
          )}
          <span>{t.simplifyBtn}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 text-xs text-[#525A65]">
        {t.targetLabel}{" "}
        <strong className="text-[#141923]">
          {activeDocTitle || t.noDocTarget}
        </strong>
        {activeDocTitle ? ` (${wordCount.toLocaleString()} ${t.wordsLabel})` : ""}
      </div>

      {activeDocUnrelated && activeDocTitle && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-[#FFFBEB] px-4 py-3 text-xs text-[#78350F]"
        >
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>{t.unrelatedBanner(activeDocTitle)}</span>
        </div>
      )}

      <ApiErrorBanner
        error={apiError?.message ?? null}
        requiresApiKey={apiError?.requiresApiKey}
        t={tErrors}
        onOpenSettings={onOpenSettings}
        onDismiss={onDismissError}
      />

      {simplificationText ? (
        <div className="mt-6">
          <div
            dir={simplificationLang === "ur" ? "rtl" : "ltr"}
            className="rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] p-6"
          >
            <MarkdownRenderer content={simplificationText} />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ReadAloudButton
              text={simplificationText}
              language={simplificationLang}
              userApiKey={userApiKey}
              t={tTts}
              audioFallbackError={uiExtra.audioFallbackError}
              onError={onReportError}
              variant="primary"
            />

            <button
              type="button"
              disabled={pdfDownloadingKey === "summary"}
              onClick={() => {
                const disputeHeading = extractDisputeHeading(simplificationText);
                onDownloadPdf(
                  "summary",
                  simplificationText,
                  disputeHeading,
                  "summary",
                  simplificationLang,
                  buildSafePdfSlug(
                    disputeHeading,
                    simplificationLang === "en" ? "" : simplificationLang
                  )
                );
              }}
              className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
            >
              {pdfDownloadingKey === "summary" ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <Download size={14} aria-hidden="true" />
              )}
              <span>{t.downloadPdf}</span>
            </button>

            <LanguageTranslateBar
              id="simplifier-target-lang"
              targetLang={targetLang}
              onChangeLang={setTargetLang}
              languages={languages}
              translateLabel={t.translateLabel}
              buttonLabel={t.translateBtn}
              loading={translateLoading}
              onTranslate={() => onTranslate(targetLang)}
            />
          </div>

          {translatedSimplification && (
            <div
              ref={translatedSectionRef}
              className="mt-6 scroll-mt-20 border-t border-[#EAE8E1] pt-6"
            >
              <div className="font-mono-label text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase">
                {t.translatedEyebrow}
              </div>
              <h3 className="font-serif-display mt-1 text-xl font-semibold text-[#141923]">
                {t.translatedTitle(translatedLangLabel)}
              </h3>
              <p className="mt-1 text-xs text-[#525A65]">{t.citationNote}</p>
              <div
                dir={translatedSimplification.lang === "ur" ? "rtl" : "ltr"}
                className="mt-3 rounded-xl border border-[#EAE8E1] bg-[#FFFDF8] p-6"
              >
                <MarkdownRenderer content={translatedSimplification.text} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <ReadAloudButton
                  text={translatedSimplification.text}
                  language={translatedSimplification.lang}
                  userApiKey={userApiKey}
                  t={tTts}
                  audioFallbackError={uiExtra.audioFallbackError}
                  onError={onReportError}
                  variant="primary"
                />
                <button
                  type="button"
                  disabled={pdfDownloadingKey === "summary_tr"}
                  onClick={() => {
                    const disputeHeading = extractDisputeHeading(
                      translatedSimplification.text,
                      simplificationText
                    );
                    onDownloadPdf(
                      "summary_tr",
                      translatedSimplification.text,
                      disputeHeading,
                      "summary",
                      translatedSimplification.lang,
                      buildSafePdfSlug(
                        disputeHeading,
                        translatedSimplification.lang
                      )
                    );
                  }}
                  className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{t.downloadTranslatedPdf(translatedLangLabel)}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-[#D4D1C7] bg-[#FAF9F6] px-5 py-6 text-center text-sm text-[#525A65]">
          {activeDocTitle ? t.emptyPrompt : t.uploadFirstPrompt}
        </div>
      )}
    </section>
  );
}
