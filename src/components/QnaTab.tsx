"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Send, Download } from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import ApiErrorBanner from "./ApiErrorBanner";
import LanguageTranslateBar from "./LanguageTranslateBar";
import ReadAloudButton from "./ReadAloudButton";
import type { ChatMessage } from "@/lib/gemini_engine";
import type { AppLanguage, UIStrings } from "@/lib/i18n";
import {
  EN_LOCALIZED_EXTRAS,
  type LocalizedExtras,
} from "@/lib/i18n_extras";

interface QnaTabProps {
  hasActiveDoc: boolean;
  chatHistory: ChatMessage[];
  chatInput: string;
  setChatInput: (v: string) => void;
  chatLoading: boolean;
  translateLoading: boolean;
  selectedLanguage: AppLanguage;
  languages: Record<string, string>;
  userApiKey: string;
  t: UIStrings["qna"];
  tTts: UIStrings["tts"];
  tErrors: UIStrings["errors"];
  uiExtra?: LocalizedExtras["ui"];
  pdfDownloadingKey: string | null;
  apiError: { message: string; requiresApiKey?: boolean } | null;
  onDismissError: () => void;
  onReportError: (err: { message: string; requiresApiKey?: boolean }) => void;
  onOpenSettings: () => void;
  onSendQuery: (queryText: string) => void;
  onTranslateLatest: (targetLang: AppLanguage) => void;
  onDownloadPdf: (
    key: string,
    content: string,
    title: string,
    docType: "chat",
    language: string,
    fileName: string
  ) => void;
}

export default function QnaTab({
  hasActiveDoc,
  chatHistory,
  chatInput,
  setChatInput,
  chatLoading,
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
  onSendQuery,
  onTranslateLatest,
  onDownloadPdf,
}: QnaTabProps) {
  const [targetLang, setTargetLang] = useState<AppLanguage>(
    selectedLanguage === "en" ? "hi" : "en"
  );

  useEffect(() => {
    setTargetLang(selectedLanguage === "en" ? "hi" : "en");
  }, [selectedLanguage]);

  const langLabel = languages[selectedLanguage] ?? "English";
  const latestAssistantMsg = [...chatHistory]
    .reverse()
    .find((m) => m.role === "assistant");

  const activeSpeechLang = latestAssistantMsg?.translated
    ? (latestAssistantMsg.translatedLang ?? targetLang)
    : (latestAssistantMsg?.outputLang ?? selectedLanguage);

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
      </div>

      {hasActiveDoc && (
        <div className="mt-5">
          <div className="font-mono-label mb-2.5 text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase">
            {t.quickQuestionsLabel}
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {t.starterQuestions.map((qText, idx) => (
              <button
                key={idx}
                type="button"
                disabled={chatLoading}
                onClick={() => onSendQuery(qText)}
                className="rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] px-3.5 py-2.5 text-left text-xs sm:text-[0.83rem] font-medium text-[#1F2937] transition hover:border-[#182D4F]/40 hover:bg-white disabled:opacity-50 cursor-pointer"
              >
                {qText}
              </button>
            ))}
          </div>
        </div>
      )}

      <hr className="my-6 border-[#EAE8E1]" />

      <div aria-live="polite">
        {chatHistory.map((msg, idx) =>
          msg.role === "user" ? (
            <div key={idx} dir="auto" className="chat-user">
              <div className="font-mono-label text-[0.68rem] font-medium tracking-wider text-[#182D4F] uppercase">
                {t.citizenQuery}
              </div>
              <div className="mt-1 text-sm text-[#141923]">{msg.content}</div>
            </div>
          ) : (
            <div key={idx}>
              <div
                dir={
                  (msg.outputLang ?? selectedLanguage) === "ur" ? "rtl" : "ltr"
                }
                className="chat-assistant"
              >
                <div className="font-mono-label text-[0.68rem] font-medium tracking-wider text-[#0F766E] uppercase">
                  {t.counselLabel}
                </div>
                <div className="mt-2">
                  <MarkdownRenderer content={msg.content} />
                </div>
              </div>
              {msg.translated && (
                <div
                  dir={msg.translatedLang === "ur" ? "rtl" : "ltr"}
                  className="chat-assistant chat-translated"
                >
                  <div className="font-mono-label text-[0.68rem] font-medium tracking-wider text-[#B45309] uppercase">
                    {t.translationLabel(
                      languages[msg.translatedLang ?? ""] ??
                        languages[targetLang] ??
                        langLabel
                    )}
                  </div>
                  <div className="mt-2">
                    <MarkdownRenderer content={msg.translated} />
                  </div>
                </div>
              )}
            </div>
          )
        )}

        {chatLoading && (
          <div
            role="status"
            className="chat-assistant flex items-center gap-2 text-sm text-[#182D4F]"
          >
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            <span>{t.analyzing}</span>
          </div>
        )}
      </div>

      {chatHistory.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {latestAssistantMsg && (
            <ReadAloudButton
              text={latestAssistantMsg.translated || latestAssistantMsg.content}
              language={activeSpeechLang}
              userApiKey={userApiKey}
              t={tTts}
              audioFallbackError={uiExtra.audioFallbackError}
              onError={onReportError}
              variant="outline"
            />
          )}

          <button
            type="button"
            disabled={pdfDownloadingKey === "chat"}
            onClick={() => {
              const chatMd = chatHistory
                .map((m) => {
                  const role =
                    m.role === "user" ? t.citizenQuery : t.counselLabel;
                  const trLangName =
                    languages[m.translatedLang ?? ""] ??
                    languages[targetLang] ??
                    langLabel;
                  const trBlock = m.translated
                    ? `\n\n#### ${t.translationLabel(trLangName)}\n${m.translated}`
                    : "";
                  return `### ${role}\n${m.content}${trBlock}\n\n---\n\n`;
                })
                .join("");
              onDownloadPdf(
                "chat",
                chatMd,
                uiExtra.pdfConsultationTitle,
                "chat",
                activeSpeechLang,
                "legal_qa_consultation.pdf"
              );
            }}
            className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
          >
            <Download size={14} aria-hidden="true" />
            <span>{t.exportPdf}</span>
          </button>

          <LanguageTranslateBar
            id="qna-target-lang"
            targetLang={targetLang}
            onChangeLang={setTargetLang}
            languages={languages}
            translateLabel={uiExtra.translateSelectAria}
            buttonLabel={t.translateBtn}
            loading={translateLoading}
            onTranslate={() => onTranslateLatest(targetLang)}
          />
        </div>
      )}

      <ApiErrorBanner
        error={apiError?.message ?? null}
        requiresApiKey={apiError?.requiresApiKey}
        t={tErrors}
        onOpenSettings={onOpenSettings}
        onDismiss={onDismissError}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSendQuery(chatInput);
        }}
        className="mt-5 flex gap-2.5"
      >
        <label htmlFor="qna-query-input" className="sr-only">
          {t.inputPlaceholder}
        </label>
        <input
          id="qna-query-input"
          type="text"
          dir="auto"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder={t.inputPlaceholder}
          className="flex-1 rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-4 py-3 text-sm text-[#141923] placeholder:text-[#525A65] focus:border-[#182D4F] focus:bg-white"
        />
        <button
          type="submit"
          disabled={chatLoading || !chatInput.trim()}
          className="btn-navy inline-flex items-center gap-2 rounded-lg px-5 text-sm font-medium cursor-pointer"
        >
          <Send size={15} aria-hidden="true" />
          <span>{t.askBtn}</span>
        </button>
      </form>
    </section>
  );
}
