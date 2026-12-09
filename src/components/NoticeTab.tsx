"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Loader2, Download, ArrowRight } from "lucide-react";
import ApiErrorBanner from "./ApiErrorBanner";
import LanguageTranslateBar from "./LanguageTranslateBar";
import ReadAloudButton from "./ReadAloudButton";
import type { AppLanguage, UIStrings } from "@/lib/i18n";
import {
  EN_LOCALIZED_EXTRAS,
  type LocalizedExtras,
} from "@/lib/i18n_extras";

interface NoticeTabProps {
  noticeMatter: string;
  setNoticeMatter: (v: string) => void;
  senderInfo: string;
  setSenderInfo: (v: string) => void;
  recipientInfo: string;
  setRecipientInfo: (v: string) => void;
  claimAmt: string;
  setClaimAmt: (v: string) => void;
  factsInput: string;
  setFactsInput: (v: string) => void;
  demandsInput: string;
  setDemandsInput: (v: string) => void;
  onFieldEdit?: () => void;
  legalNoticeDraft: string | null;
  noticeLang?: AppLanguage;
  translatedNotice: { lang: AppLanguage; text: string } | null;
  noticeLoading: boolean;
  translateLoading: boolean;
  selectedLanguage: AppLanguage;
  languages: Record<string, string>;
  userApiKey: string;
  t: UIStrings["notice"];
  tTts: UIStrings["tts"];
  tErrors: UIStrings["errors"];
  uiExtra?: LocalizedExtras["ui"];
  pdfDownloadingKey: string | null;
  apiError: { message: string; requiresApiKey?: boolean } | null;
  onDismissError: () => void;
  onReportError: (err: { message: string; requiresApiKey?: boolean }) => void;
  onOpenSettings: () => void;
  onGenerateNotice: () => void;
  onTranslate: (targetLang: AppLanguage) => void;
  onDownloadPdf: (
    key: string,
    content: string,
    title: string,
    docType: "notice",
    language: string,
    fileName: string
  ) => void;
}

export default function NoticeTab({
  noticeMatter,
  setNoticeMatter,
  senderInfo,
  setSenderInfo,
  recipientInfo,
  setRecipientInfo,
  claimAmt,
  setClaimAmt,
  factsInput,
  setFactsInput,
  demandsInput,
  setDemandsInput,
  onFieldEdit,
  legalNoticeDraft,
  noticeLang,
  translatedNotice,
  noticeLoading,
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
  onGenerateNotice,
  onTranslate,
  onDownloadPdf,
}: NoticeTabProps) {
  const effectiveNoticeLang = noticeLang ?? selectedLanguage;
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [copiedTranslatedNotice, setCopiedTranslatedNotice] = useState(false);
  const [targetLang, setTargetLang] = useState<AppLanguage>(
    selectedLanguage === "en" ? "hi" : "en"
  );

  useEffect(() => {
    setTargetLang(selectedLanguage === "en" ? "hi" : "en");
  }, [selectedLanguage]);

  const translatedLangLabel = translatedNotice
    ? (languages[translatedNotice.lang] ?? translatedNotice.lang)
    : "";

  const handleEdit = (setter: (v: string) => void, val: string) => {
    onFieldEdit?.();
    setter(val);
  };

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

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3.5">
          <div>
            <label
              htmlFor="notice-matter-input"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.matterLabel}
            </label>
            <input
              id="notice-matter-input"
              type="text"
              dir="auto"
              value={noticeMatter}
              onChange={(e) => handleEdit(setNoticeMatter, e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white"
            />
          </div>
          <div>
            <label
              htmlFor="notice-sender-input"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.senderLabel}
            </label>
            <input
              id="notice-sender-input"
              type="text"
              dir="auto"
              value={senderInfo}
              onChange={(e) => handleEdit(setSenderInfo, e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white"
            />
          </div>
          <div>
            <label
              htmlFor="notice-amount-input"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.amountLabel}
            </label>
            <input
              id="notice-amount-input"
              type="text"
              dir="auto"
              value={claimAmt}
              onChange={(e) => handleEdit(setClaimAmt, e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white"
            />
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <label
              htmlFor="notice-recipient-input"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.recipientLabel}
            </label>
            <input
              id="notice-recipient-input"
              type="text"
              dir="auto"
              value={recipientInfo}
              onChange={(e) => handleEdit(setRecipientInfo, e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white"
            />
          </div>
          <div>
            <label
              htmlFor="notice-facts-textarea"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.factsLabel}
            </label>
            <textarea
              id="notice-facts-textarea"
              dir="auto"
              rows={3}
              value={factsInput}
              onChange={(e) => handleEdit(setFactsInput, e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] p-2.5 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white"
            />
          </div>
          <div>
            <label
              htmlFor="notice-demands-textarea"
              className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
            >
              {t.demandsLabel}
            </label>
            <textarea
              id="notice-demands-textarea"
              dir="auto"
              rows={3}
              value={demandsInput}
              onChange={(e) => handleEdit(setDemandsInput, e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] p-2.5 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white"
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={noticeLoading}
        aria-busy={noticeLoading}
        onClick={onGenerateNotice}
        className="btn-navy mt-5 inline-flex h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-medium cursor-pointer"
      >
        {noticeLoading && (
          <Loader2 size={15} className="animate-spin" aria-hidden="true" />
        )}
        <span>{t.draftBtn}</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>

      <ApiErrorBanner
        error={apiError?.message ?? null}
        requiresApiKey={apiError?.requiresApiKey}
        t={tErrors}
        onOpenSettings={onOpenSettings}
        onDismiss={onDismissError}
      />

      {legalNoticeDraft && (
        <div className="mt-6 border-t border-[#EAE8E1] pt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-serif-display text-xl font-semibold text-[#141923]">
              {t.readyTitle}
            </h3>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(legalNoticeDraft);
                setCopiedNotice(true);
                setTimeout(() => setCopiedNotice(false), 2000);
              }}
              className="btn-outline inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              {copiedNotice ? (
                <Check size={13} aria-hidden="true" />
              ) : (
                <Copy size={13} aria-hidden="true" />
              )}
              {copiedNotice ? t.copiedBtn : t.copyBtn}
            </button>
          </div>
          <pre
            dir={effectiveNoticeLang === "ur" ? "rtl" : "ltr"}
            className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-5 text-xs sm:text-sm leading-relaxed text-[#1F2937]"
          >
            {legalNoticeDraft}
          </pre>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ReadAloudButton
              text={legalNoticeDraft}
              language={effectiveNoticeLang}
              userApiKey={userApiKey}
              t={tTts}
              audioFallbackError={uiExtra.audioFallbackError}
              onError={onReportError}
              variant="primary"
            />

            <button
              type="button"
              disabled={pdfDownloadingKey === "notice"}
              onClick={() =>
                onDownloadPdf(
                  "notice",
                  legalNoticeDraft,
                  `${uiExtra.pdfNoticeTitlePrefix}: ${noticeMatter.slice(0, 40)}`,
                  "notice",
                  effectiveNoticeLang,
                  `legal_notice_${noticeMatter.toLowerCase().slice(0, 20).replace(/[^a-z0-9]+/g, "_") || "draft"}${effectiveNoticeLang === "en" ? "" : `_${effectiveNoticeLang}`}.pdf`
                )
              }
              className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
            >
              <Download size={14} aria-hidden="true" />
              <span>{t.downloadPdf}</span>
            </button>

            <LanguageTranslateBar
              id="notice-target-lang"
              targetLang={targetLang}
              onChangeLang={setTargetLang}
              languages={languages}
              translateLabel={uiExtra.translateSelectAria}
              buttonLabel={t.translateBtn}
              loading={translateLoading}
              onTranslate={() => onTranslate(targetLang)}
            />
          </div>

          {translatedNotice && (
            <div className="mt-6 border-t border-[#EAE8E1] pt-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-serif-display text-xl font-semibold text-[#141923]">
                  {t.translatedTitle(translatedLangLabel)}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(translatedNotice.text);
                    setCopiedTranslatedNotice(true);
                    setTimeout(() => setCopiedTranslatedNotice(false), 2000);
                  }}
                  className="btn-outline inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  {copiedTranslatedNotice ? (
                    <Check size={13} aria-hidden="true" />
                  ) : (
                    <Copy size={13} aria-hidden="true" />
                  )}
                  {copiedTranslatedNotice ? t.copiedBtn : t.copyBtn}
                </button>
              </div>
              <pre
                dir={translatedNotice.lang === "ur" ? "rtl" : "ltr"}
                className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-[#E5E3DC] bg-[#FFFDF8] p-5 text-xs sm:text-sm leading-relaxed text-[#1F2937]"
              >
                {translatedNotice.text}
              </pre>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <ReadAloudButton
                  text={translatedNotice.text}
                  language={translatedNotice.lang}
                  userApiKey={userApiKey}
                  t={tTts}
                  audioFallbackError={uiExtra.audioFallbackError}
                  onError={onReportError}
                  variant="primary"
                />
                <button
                  type="button"
                  disabled={pdfDownloadingKey === "notice_tr"}
                  onClick={() =>
                    onDownloadPdf(
                      "notice_tr",
                      translatedNotice.text,
                      `${uiExtra.pdfNoticeTitlePrefix} (${translatedLangLabel}): ${noticeMatter.slice(0, 40)}`,
                      "notice",
                      translatedNotice.lang,
                      `legal_notice_${translatedNotice.lang}.pdf`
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
