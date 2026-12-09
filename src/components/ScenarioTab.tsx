"use client";

import React, { useEffect, useState } from "react";
import { Loader2, ArrowRight, Download } from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import ApiErrorBanner from "./ApiErrorBanner";
import LanguageTranslateBar from "./LanguageTranslateBar";
import ReadAloudButton from "./ReadAloudButton";
import type { CitizenScenario } from "@/lib/legal_knowledge";
import type { AppLanguage, UIStrings } from "@/lib/i18n";
import {
  EN_LOCALIZED_EXTRAS,
  type LocalizedExtras,
  type LocalizedScenarioText,
} from "@/lib/i18n_extras";

interface ScenarioTabProps {
  scenarios: CitizenScenario[];
  localizedScenarios?: Record<string, LocalizedScenarioText>;
  scenarioMode: "preset" | "custom";
  setScenarioMode: (m: "preset" | "custom") => void;
  selectedScenarioId: string;
  onScenarioChange: (id: string) => void;
  customProblemText: string;
  setCustomProblemText: (v: string) => void;
  scenarioWarning: string | null;
  scenarioText: string | null;
  scenarioLang?: AppLanguage;
  translatedScenario: { lang: AppLanguage; text: string } | null;
  scenarioLoading: boolean;
  translateLoading: boolean;
  selectedLanguage: AppLanguage;
  languages: Record<string, string>;
  userApiKey: string;
  t: UIStrings["scenario"];
  tTts: UIStrings["tts"];
  tErrors: UIStrings["errors"];
  uiExtra?: LocalizedExtras["ui"];
  pdfDownloadingKey: string | null;
  apiError: { message: string; requiresApiKey?: boolean } | null;
  onDismissError: () => void;
  onReportError: (err: { message: string; requiresApiKey?: boolean }) => void;
  onOpenSettings: () => void;
  onRunScenario: (description: string) => void;
  onTranslate: (targetLang: AppLanguage) => void;
  onDownloadPdf: (
    key: string,
    content: string,
    title: string,
    docType: "scenario",
    language: string,
    fileName: string
  ) => void;
}

export default function ScenarioTab({
  scenarios,
  localizedScenarios = EN_LOCALIZED_EXTRAS.scenarios,
  scenarioMode,
  setScenarioMode,
  selectedScenarioId,
  onScenarioChange,
  customProblemText,
  setCustomProblemText,
  scenarioWarning,
  scenarioText,
  scenarioLang,
  translatedScenario,
  scenarioLoading,
  translateLoading,
  selectedLanguage,
  languages,
  userApiKey,
  t,
  tTts,
  tErrors,
  uiExtra = EN_LOCALIZED_EXTRAS.ui,
  pdfDownloadingKey,
  apiError,
  onDismissError,
  onReportError,
  onOpenSettings,
  onRunScenario,
  onTranslate,
  onDownloadPdf,
}: ScenarioTabProps) {
  const effectiveScenarioLang = scenarioLang ?? selectedLanguage;
  const [targetLang, setTargetLang] = useState<AppLanguage>(
    selectedLanguage === "en" ? "hi" : "en"
  );

  useEffect(() => {
    setTargetLang(selectedLanguage === "en" ? "hi" : "en");
  }, [selectedLanguage]);

  const selectedScenarioObj =
    scenarios.find((s) => s.id === selectedScenarioId) ?? scenarios[0];
  const selectedLocalized = selectedScenarioObj
    ? (localizedScenarios[selectedScenarioObj.id] ?? selectedScenarioObj)
    : null;

  const translatedLangLabel = translatedScenario
    ? (languages[translatedScenario.lang] ?? translatedScenario.lang)
    : "";

  return (
    <section className="paper-card rounded-2xl p-6 sm:p-8">
      <div className="border-b border-[#EAE8E1] pb-5">
        <div className="font-mono-label text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase">
          {t.eyebrow}
        </div>
        <h2 className="font-serif-display mt-1 text-2xl font-semibold text-[#141923]">
          {t.title}
        </h2>
        <p className="mt-1 text-sm text-[#374151]">{t.description}</p>
        <p className="mt-2 inline-block rounded-md border border-[#E5E3DC] bg-[#FAF9F6] px-2.5 py-1 text-xs text-[#374151]">
          {t.standaloneNote}
        </p>
      </div>

      <div className="mt-5">
        <span className="font-mono-label mb-2 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase">
          {t.inputModeLabel}
        </span>
        <div
          role="group"
          aria-label={t.inputModeLabel}
          className="inline-flex rounded-lg border border-[#DCD9D0] bg-[#F7F6F2] p-0.5"
        >
          <button
            type="button"
            aria-pressed={scenarioMode === "preset"}
            onClick={() => setScenarioMode("preset")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              scenarioMode === "preset"
                ? "bg-white text-[#141923] shadow-sm"
                : "text-[#525A65] hover:text-[#141923]"
            }`}
          >
            {t.presetModeBtn}
          </button>
          <button
            type="button"
            aria-pressed={scenarioMode === "custom"}
            onClick={() => setScenarioMode("custom")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              scenarioMode === "custom"
                ? "bg-white text-[#141923] shadow-sm"
                : "text-[#525A65] hover:text-[#141923]"
            }`}
          >
            {t.customModeBtn}
          </button>
        </div>
      </div>

      {scenarioMode === "preset" && selectedScenarioObj && selectedLocalized ? (
        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="scenario-preset-select"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.selectScenarioLabel}
            </label>
            <select
              id="scenario-preset-select"
              value={selectedScenarioId}
              onChange={(e) => onScenarioChange(e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2.5 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white"
            >
              {scenarios.map((s) => {
                const loc = localizedScenarios[s.id] ?? s;
                return (
                  <option key={s.id} value={s.id}>
                    {loc.title} ({loc.category})
                  </option>
                );
              })}
            </select>
          </div>
          <p className="rounded-lg border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm text-[#374151]">
            <strong className="text-[#141923]">
              {t.scenarioSummaryLabel}
            </strong>{" "}
            {selectedLocalized.description}
          </p>
          <button
            type="button"
            disabled={scenarioLoading}
            aria-busy={scenarioLoading}
            onClick={() => onRunScenario(selectedScenarioObj.description)}
            className="btn-navy inline-flex h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-medium cursor-pointer"
          >
            {scenarioLoading && (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            )}
            <span>{t.findProcedureBtn}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="scenario-custom-textarea"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.describeIssueLabel}
            </label>
            <textarea
              id="scenario-custom-textarea"
              dir="auto"
              rows={4}
              value={customProblemText}
              onChange={(e) => setCustomProblemText(e.target.value)}
              placeholder={t.customPlaceholder}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] p-3 text-sm text-[#141923] placeholder:text-[#525A65] focus:border-[#182D4F] focus:bg-white"
            />
          </div>
          {scenarioWarning && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 bg-[#FFFBEB] px-3.5 py-2 text-xs text-[#92400E]"
            >
              {scenarioWarning}
            </div>
          )}
          <button
            type="button"
            disabled={scenarioLoading}
            aria-busy={scenarioLoading}
            onClick={() => onRunScenario(customProblemText)}
            className="btn-navy inline-flex h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-medium cursor-pointer"
          >
            {scenarioLoading && (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            )}
            <span>{t.analyzeCustomBtn}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <ApiErrorBanner
        error={apiError?.message ?? null}
        requiresApiKey={apiError?.requiresApiKey}
        t={tErrors}
        onOpenSettings={onOpenSettings}
        onDismiss={onDismissError}
      />

      {scenarioText && (
        <div className="mt-6 border-t border-[#EAE8E1] pt-6">
          <div className="font-mono-label text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase">
            {t.actionPlanEyebrow}
          </div>
          <h3 className="font-serif-display mt-1 mb-3 text-xl font-semibold text-[#141923]">
            {t.roadmapTitle}
          </h3>
          <div
            dir={effectiveScenarioLang === "ur" ? "rtl" : "ltr"}
            className="rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] p-6"
          >
            <MarkdownRenderer content={scenarioText} />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ReadAloudButton
              text={scenarioText}
              language={effectiveScenarioLang}
              userApiKey={userApiKey}
              t={tTts}
              audioFallbackError={uiExtra.audioFallbackError}
              onError={onReportError}
              variant="primary"
            />

            <button
              type="button"
              disabled={pdfDownloadingKey === "scenario"}
              onClick={() =>
                onDownloadPdf(
                  "scenario",
                  scenarioText,
                  uiExtra.pdfRoadmapTitle,
                  "scenario",
                  effectiveScenarioLang,
                  effectiveScenarioLang === "en"
                    ? "citizen_procedure_roadmap.pdf"
                    : `citizen_procedure_roadmap_${effectiveScenarioLang}.pdf`
                )
              }
              className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
            >
              <Download size={14} aria-hidden="true" />
              <span>{t.downloadPdf}</span>
            </button>

            <LanguageTranslateBar
              id="scenario-target-lang"
              targetLang={targetLang}
              onChangeLang={setTargetLang}
              languages={languages}
              translateLabel={uiExtra.translateSelectAria}
              buttonLabel={t.translateBtn}
              loading={translateLoading}
              onTranslate={() => onTranslate(targetLang)}
            />
          </div>

          {translatedScenario && (
            <div className="mt-6 border-t border-[#EAE8E1] pt-6">
              <h3 className="font-serif-display mb-3 text-xl font-semibold text-[#141923]">
                {t.translatedTitle(translatedLangLabel)}
              </h3>
              <div
                dir={translatedScenario.lang === "ur" ? "rtl" : "ltr"}
                className="rounded-xl border border-[#EAE8E1] bg-[#FFFDF8] p-6"
              >
                <MarkdownRenderer content={translatedScenario.text} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <ReadAloudButton
                  text={translatedScenario.text}
                  language={translatedScenario.lang}
                  userApiKey={userApiKey}
                  t={tTts}
                  audioFallbackError={uiExtra.audioFallbackError}
                  onError={onReportError}
                  variant="primary"
                />
                <button
                  type="button"
                  disabled={pdfDownloadingKey === "scenario_tr"}
                  onClick={() =>
                    onDownloadPdf(
                      "scenario_tr",
                      translatedScenario.text,
                      `${uiExtra.pdfRoadmapTitle} (${translatedLangLabel})`,
                      "scenario",
                      translatedScenario.lang,
                      `citizen_procedure_roadmap_${translatedScenario.lang}.pdf`
                    )
                  }
                  className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{t.downloadTranslatedPdf(translatedLangLabel)}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
