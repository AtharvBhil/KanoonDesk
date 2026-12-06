"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Send, Download, Languages } from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import ApiErrorBanner from "./ApiErrorBanner";
import type { ChatMessage } from "@/lib/gemini_engine";
import type { AppLanguage, UIStrings } from "@/lib/i18n";

interface QnaTabProps {
  hasActiveDoc: boolean;
  chatHistory: ChatMessage[];
  chatInput: string;
  setChatInput: (v: string) => void;
  chatLoading: boolean;
  translateLoading: boolean;
  selectedLanguage: AppLanguage;
  languages: Record<string, string>;
  t: UIStrings["qna"];
  tErrors: UIStrings["errors"];
  pdfDownloadingKey: string | null;
  apiError: { message: string; requiresApiKey?: boolean } | null;
  onDismissError: () => void;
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
  t,
  tErrors,
  pdfDownloadingKey,
  apiError,
  onDismissError,
  onOpenSettings,
  onSendQuery,
  onTranslateLatest,
  onDownloadPdf,
}: QnaTabProps) {
  const [targetLang, setTargetLang] = useState<AppLanguage>(
    selectedLanguage === "en" ? "hi" : selectedLanguage
  );

  useEffect(() => {
    if (selectedLanguage !== "en") {
      setTargetLang(selectedLanguage);
    }
  }, [selectedLanguage]);

  const langLabel = languages[selectedLanguage] ?? "English";

  return (
    <section className="paper-card rounded-2xl p-6 sm:p-8">
      <div className="border-b border-[#EAE8E1] pb-5">
        <div className="font-mono-label text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
          {t.eyebrow}
        </div>
        <h3 className="font-serif-display mt-1 text-2xl font-semibold text-[#141923]">
          {t.title}
        </h3>
        <p className="mt-1 text-sm text-[#4B5563]">{t.description}</p>
      </div>

      {hasActiveDoc && (
        <div className="mt-5">
          <div className="font-mono-label mb-2.5 text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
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

      <div>
        {chatHistory.map((msg, idx) =>
          msg.role === "user" ? (
            <div key={idx} className="chat-user">
              <div className="font-mono-label text-[0.68rem] font-medium tracking-wider text-[#182D4F] uppercase">
                {t.citizenQuery}
              </div>
              <div className="mt-1 text-sm text-[#141923]">{msg.content}</div>
            </div>
          ) : (
            <div key={idx}>
              <div className="chat-assistant">
                <div className="font-mono-label text-[0.68rem] font-medium tracking-wider text-[#0F766E] uppercase">
                  {t.counselLabel}
                </div>
                <div className="mt-2">
                  <MarkdownRenderer content={msg.content} />
                </div>
              </div>
              {msg.translated && (
                <div className="chat-assistant chat-translated">
                  <div className="font-mono-label text-[0.68rem] font-medium tracking-wider text-[#B45309] uppercase">
                    {t.translationLabel(langLabel)}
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
          <div className="chat-assistant flex items-center gap-2 text-sm text-[#182D4F]">
            <Loader2 size={16} className="animate-spin" />
            {t.analyzing}
          </div>
        )}
      </div>

      {chatHistory.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={pdfDownloadingKey === "chat"}
            onClick={() => {
              const targetLangName = languages[targetLang] ?? langLabel;
              const chatMd = chatHistory
                .map((m) => {
                  const role =
                    m.role === "user" ? t.citizenQuery : t.counselLabel;
                  const trBlock = m.translated
                    ? `\n\n#### ${t.translationLabel(targetLangName)}\n${m.translated}`
                    : "";
                  return `### ${role}\n${m.content}${trBlock}\n\n---\n\n`;
                })
                .join("");
              onDownloadPdf(
                "chat",
                chatMd,
                "Legal Consultation Record",
                "chat",
                selectedLanguage,
                "legal_qa_consultation.pdf"
              );
            }}
            className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
          >
            <Download size={14} />
            <span>{t.exportPdf}</span>
          </button>

          <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#DCD9D0] bg-[#FAF9F6] p-1">
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value as AppLanguage)}
              className="rounded-md border border-[#DCD9D0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141923] focus:border-[#182D4F] focus:outline-none"
            >
              {Object.entries(languages).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={translateLoading}
              onClick={() => onTranslateLatest(targetLang)}
              className="btn-navy inline-flex h-[32px] items-center gap-1.5 rounded-md px-3.5 text-xs font-medium cursor-pointer"
            >
              {translateLoading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Languages size={13} />
              )}
              <span>{t.translateBtn}</span>
            </button>
          </div>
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
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder={t.inputPlaceholder}
          className="flex-1 rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-4 py-3 text-sm text-[#141923] placeholder:text-[#9CA3AF] focus:border-[#182D4F] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={chatLoading || !chatInput.trim()}
          className="btn-navy inline-flex items-center gap-2 rounded-lg px-5 text-sm font-medium cursor-pointer"
        >
          <Send size={15} />
          <span>{t.askBtn}</span>
        </button>
      </form>
    </section>
  );
}
