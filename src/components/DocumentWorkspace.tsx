"use client";

import React, { useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  FileText,
  Upload,
  Camera,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import type { DocumentValidationResult } from "@/lib/document_validator";
import type { UIStrings } from "@/lib/i18n";
import {
  EN_LOCALIZED_EXTRAS,
  type LocalizedExtras,
} from "@/lib/i18n_extras";
import ApiErrorBanner from "./ApiErrorBanner";

const CameraCaptureModal = dynamic(() => import("./CameraCaptureModal"), {
  ssr: false,
});

interface DocumentWorkspaceProps {
  activeDocTitle: string;
  activeDocUnrelated: boolean;
  wordCount: number;
  userApiKey: string;
  selectedModel: string;
  t: UIStrings["workspace"];
  tErrors: UIStrings["errors"];
  uiExtra?: LocalizedExtras["ui"];
  onOpenSettings: () => void;
  onDocumentActivated: (
    title: string,
    text: string,
    isUnrelated?: boolean
  ) => void;
}

interface UploadSummaryMeta {
  type: "pdf" | "txt" | "image";
  wordCount: number;
  pages: number;
  fileCount: number;
  fileName: string;
  unrelated: boolean;
}

export default function DocumentWorkspace({
  activeDocTitle,
  activeDocUnrelated,
  wordCount,
  userApiKey,
  selectedModel,
  t,
  tErrors,
  uiExtra = EN_LOCALIZED_EXTRAS.ui,
  onOpenSettings,
  onDocumentActivated,
}: DocumentWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<UploadSummaryMeta | null>(null);
  const [uploadError, setUploadError] = useState<{
    message: string;
    requiresApiKey?: boolean;
  } | null>(null);
  const [pendingWarning, setPendingWarning] = useState<{
    fileName: string;
    text: string;
    validation: DocumentValidationResult;
  } | null>(null);

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setUploadLoading(true);
    setUploadError(null);
    setPendingWarning(null);
    setUploadMeta(null);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);

    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("files", f));
      if (userApiKey.trim()) fd.append("apiKey", userApiKey.trim());
      fd.append("modelName", selectedModel);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError({
          message: data.error || "Upload failed",
          requiresApiKey: Boolean(data.requiresApiKey),
        });
        return;
      }

      const validation: DocumentValidationResult = data.validation;

      if (validation.status === "empty" || validation.status === "unrelated") {
        setPendingWarning({
          fileName: data.fileName,
          text: data.text,
          validation,
        });
        return;
      }

      onDocumentActivated(data.fileName, data.text, false);
      setUploadMeta({
        type: data.type,
        wordCount: data.wordCount,
        pages: data.pages,
        fileCount: data.fileCount,
        fileName: data.fileName,
        unrelated: false,
      });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setUploadError({
        message: isAbort
          ? uiExtra.docTimeoutError
          : err instanceof Error
            ? err.message
            : uiExtra.networkError,
      });
    } finally {
      clearTimeout(timer);
      setUploadLoading(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      processFiles(files);
    }
    e.target.value = "";
  };

  const handleLoadUnrelatedAnyway = () => {
    if (!pendingWarning) return;
    onDocumentActivated(pendingWarning.fileName, pendingWarning.text, true);
    setUploadMeta({
      type: "txt",
      wordCount: pendingWarning.validation.wordCount,
      pages: 1,
      fileCount: 1,
      fileName: pendingWarning.fileName,
      unrelated: true,
    });
    setPendingWarning(null);
  };

  const uploadStatusNote = uploadMeta
    ? uploadMeta.unrelated
      ? `${t.unrelatedLoadedMsg} '${uploadMeta.fileName}'`
      : `${
          uploadMeta.type === "pdf"
            ? t.extractedFromPdf(
                uploadMeta.wordCount,
                uploadMeta.pages,
                uploadMeta.fileName
              )
            : uploadMeta.type === "image"
              ? uploadMeta.fileCount > 1
                ? t.loadedFromMultipleImages(
                    uploadMeta.wordCount,
                    uploadMeta.fileCount
                  )
                : t.loadedFromImage(uploadMeta.wordCount, uploadMeta.fileName)
              : t.loadedFromTxt(uploadMeta.wordCount, uploadMeta.fileName)
        } ${t.verifiedTag}`
    : null;

  return (
    <>
      <div className="paper-card mb-6 rounded-2xl p-5">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.txt,image/*"
          aria-label={t.chooseFileBtn}
          onChange={handleFileInputChange}
          className="hidden"
        />

        {/* Single Clean Aligned Header Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5E3DC] bg-[#F7F6F2] text-[#182D4F]"
            >
              <FileText size={18} />
            </div>
            <div className="min-w-0">
              <div className="font-mono-label text-[0.68rem] font-medium tracking-wider text-[#525A65] uppercase">
                {t.activeDocLabel}
              </div>
              <div className="truncate text-base font-semibold text-[#141923]">
                {activeDocTitle || t.noDocTitle}
              </div>
              {!activeDocTitle && !uploadLoading && !pendingWarning && (
                <p className="mt-0.5 text-xs text-[#525A65]">
                  {t.uploadInstruction}
                </p>
              )}
              {activeDocTitle && uploadStatusNote && !activeDocUnrelated && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-1 flex items-center gap-1.5 text-xs text-emerald-800"
                >
                  <CheckCircle2
                    size={13}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <span>{uploadStatusNote}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeDocUnrelated && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
                <AlertTriangle
                  size={12}
                  className="text-amber-700"
                  aria-hidden="true"
                />
                {t.unrelatedBadge}
              </span>
            )}
            {activeDocTitle && (
              <span className="rounded-full border border-[#E5E3DC] bg-[#F7F6F2] px-3 py-1 font-mono-label text-xs text-[#374151]">
                {wordCount.toLocaleString()} {t.words}
              </span>
            )}
            <button
              type="button"
              disabled={uploadLoading}
              onClick={() => fileInputRef.current?.click()}
              className="btn-outline inline-flex h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium cursor-pointer"
            >
              <Upload size={13} aria-hidden="true" />
              <span>{t.chooseFileBtn}</span>
            </button>
            <button
              type="button"
              disabled={uploadLoading}
              onClick={() => setCameraOpen(true)}
              className="btn-navy inline-flex h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium cursor-pointer"
            >
              <Camera size={13} aria-hidden="true" />
              <span>{t.takePhotoBtn}</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {uploadLoading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3.5 flex items-center gap-2 rounded-lg border border-[#EAE8E1] bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#182D4F]"
          >
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            <span>{t.extracting}</span>
          </div>
        )}

        {/* API / Upload Error */}
        <ApiErrorBanner
          error={uploadError?.message ?? null}
          requiresApiKey={uploadError?.requiresApiKey}
          t={tErrors}
          onOpenSettings={onOpenSettings}
          onDismiss={() => setUploadError(null)}
        />

        {/* Empty / Unreadable Alert */}
        {pendingWarning && pendingWarning.validation.status === "empty" && (
          <div
            role="alert"
            className="mt-3.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <XCircle
                size={16}
                className="mt-0.5 shrink-0 text-red-700"
                aria-hidden="true"
              />
              <div>
                <div className="font-semibold">{uiExtra.emptyDocTitle}</div>
                <p className="mt-1 leading-relaxed text-red-900">
                  {pendingWarning.validation.wordCount === 0
                    ? uiExtra.emptyNoTextMsg(pendingWarning.fileName)
                    : uiExtra.emptyTooShortMsg(
                        pendingWarning.fileName,
                        pendingWarning.validation.wordCount
                      )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Unrelated Document Warning */}
        {pendingWarning && pendingWarning.validation.status === "unrelated" && (
          <div
            role="alert"
            className="mt-3.5 rounded-xl border border-amber-300 bg-[#FFFBEB] p-3.5 text-xs text-[#78350F]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                size={16}
                className="mt-0.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="flex-1">
                <div className="font-semibold text-[#92400E]">
                  {uiExtra.unrelatedDocTitle}
                </div>
                <p className="mt-1 leading-relaxed">
                  {uiExtra.unrelatedDocMsg(
                    pendingWarning.fileName,
                    pendingWarning.validation.wordCount
                  )}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingWarning(null)}
                    className="btn-navy rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    {t.discardBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadUnrelatedAnyway}
                    className="btn-outline rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    {t.loadAnywayBtn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <CameraCaptureModal
        open={cameraOpen}
        t={t}
        cameraPreviewAria={uiExtra.cameraPreviewAria}
        onClose={() => setCameraOpen(false)}
        onCaptureFiles={processFiles}
      />
    </>
  );
}
