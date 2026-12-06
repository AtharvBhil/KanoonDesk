"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  Download,
  Languages,
  ArrowRight,
} from "lucide-react";
import ApiErrorBanner from "./ApiErrorBanner";
import type { AppLanguage, UIStrings } from "@/lib/i18n";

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
  legalNoticeDraft: string | null;
  translatedNotice: { lang: AppLanguage; text: string } | null;
  noticeLoading: boolean;
  translateLoading: boolean;
  selectedLanguage: AppLanguage;
  languages: Record<string, string>;
  t: UIStrings["notice"];
  tErrors: UIStrings["errors"];
  pdfDownloadingKey: string | null;
  apiError: { message: string; requiresApiKey?: boolean } | null;
  onDismissError: () => void;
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
  legalNoticeDraft,
  translatedNotice,
  noticeLoading,
  translateLoading,
  selectedLanguage,
  languages,
  t,
  tErrors,
  pdfDownloadingKey,
  apiError,
  onDismissError,
  onOpenSettings,
  onGenerateNotice,
  onTranslate,
  onDownloadPdf,
}: NoticeTabProps) {
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [copiedTranslatedNotice, setCopiedTranslatedNotice] = useState(false);
  const [targetLang, setTargetLang] = useState<AppLanguage>(
    selectedLanguage === "en" ? "hi" : selectedLanguage
  );

  useEffect(() => {
    if (selectedLanguage !== "en") {
      setTargetLang(selectedLanguage);
    }
  }, [selectedLanguage]);

  const translatedLangLabel = translatedNotice
    ? (languages[translatedNotice.lang] ?? translatedNotice.lang)
    : "";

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
        <p className="mt-2 inline-block rounded-md border border-[#E5E3DC] bg-[#FAF9F6] px-2.5 py-1 text-xs text-[#4B5563]">
          {t.standaloneNote}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3.5">
          <div>
            <label className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
              {t.matterLabel}
            </label>
            <input
              type="text"
              value={noticeMatter}
              onChange={(e) => setNoticeMatter(e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
              {t.senderLabel}
            </label>
            <input
              type="text"
              value={senderInfo}
              onChange={(e) => setSenderInfo(e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
              {t.amountLabel}
            </label>
            <input
              type="text"
              value={claimAmt}
              onChange={(e) => setClaimAmt(e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
              {t.recipientLabel}
            </label>
            <input
              type="text"
              value={recipientInfo}
              onChange={(e) => setRecipientInfo(e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
              {t.factsLabel}
            </label>
            <textarea
              rows={3}
              value={factsInput}
              onChange={(e) => setFactsInput(e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] p-2.5 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[0.7rem] font-medium tracking-wider text-[#6B7280] uppercase">
              {t.demandsLabel}
            </label>
            <textarea
              rows={3}
              value={demandsInput}
              onChange={(e) => setDemandsInput(e.target.value)}
              className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] p-2.5 text-sm text-[#141923] focus:border-[#182D4F] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={noticeLoading}
        onClick={onGenerateNotice}
        className="btn-navy mt-5 inline-flex h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-medium cursor-pointer"
      >
        {noticeLoading && <Loader2 size={15} className="animate-spin" />}
        <span>{t.draftBtn}</span>
        <ArrowRight size={14} />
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
            <h4 className="font-serif-display text-xl font-semibold text-[#141923]">
              {t.readyTitle}
            </h4>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(legalNoticeDraft);
                setCopiedNotice(true);
                setTimeout(() => setCopiedNotice(false), 2000);
              }}
              className="btn-outline inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              {copiedNotice ? <Check size={13} /> : <Copy size={13} />}
              {copiedNotice ? t.copiedBtn : t.copyBtn}
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-5 text-xs sm:text-sm leading-relaxed text-[#1F2937]">
            {legalNoticeDraft}
          </pre>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={pdfDownloadingKey === "notice"}
              onClick={() =>
                onDownloadPdf(
                  "notice",
                  legalNoticeDraft,
                  `Legal Notice: ${noticeMatter.slice(0, 40)}`,
                  "notice",
                  "en",
                  `legal_notice_${noticeMatter.toLowerCase().slice(0, 20).replace(/\s+/g, "_")}.pdf`
                )
              }
              className="btn-outline inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
            >
              <Download size={14} />
              <span>{t.downloadPdf}</span>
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
                onClick={() => onTranslate(targetLang)}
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

          {translatedNotice && (
            <div className="mt-6 border-t border-[#EAE8E1] pt-6">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="font-serif-display text-xl font-semibold text-[#141923]">
                  {t.translatedTitle(translatedLangLabel)}
                </h4>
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
                    <Check size={13} />
                  ) : (
                    <Copy size={13} />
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
              <button
                type="button"
                disabled={pdfDownloadingKey === "notice_tr"}
                onClick={() =>
                  onDownloadPdf(
                    "notice_tr",
                    translatedNotice.text,
                    `Legal Notice (${translatedLangLabel}): ${noticeMatter.slice(0, 40)}`,
                    "notice",
                    translatedNotice.lang,
                    `legal_notice_${translatedNotice.lang}.pdf`
                  )
                }
                className="btn-outline mt-4 inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer"
              >
                <Download size={14} />
                <span>{t.downloadTranslatedPdf(translatedLangLabel)}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
