"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Trash2, Check, X, Upload } from "lucide-react";
import type { UIStrings } from "@/lib/i18n";

interface CapturedPage {
  id: string;
  url: string;
  blob: Blob;
}

interface CameraCaptureModalProps {
  open: boolean;
  t: UIStrings["workspace"];
  cameraPreviewAria?: string;
  onClose: () => void;
  onCaptureFiles: (files: File[]) => void;
}

export default function CameraCaptureModal({
  open,
  t,
  cameraPreviewAria = "Live camera preview for scanning document pages",
  onClose,
  onCaptureFiles,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [cameraError, setCameraError] = useState(false);
  const [capturedPages, setCapturedPages] = useState<CapturedPage[]>([]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  }, []);

  const clearPages = useCallback((pagesToClear: CapturedPage[]) => {
    pagesToClear.forEach((p) => URL.revokeObjectURL(p.url));
  }, []);

  useEffect(() => {
    let active = true;

    const initCamera = async () => {
      setCameraError(false);
      stopStream();

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (active) setCameraError(true);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (active) setCameraError(true);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      void initCamera();
      document.addEventListener("keydown", handleKeyDown);
      closeButtonRef.current?.focus();
    } else {
      stopStream();
      setCapturedPages((prev) => {
        clearPages(prev);
        return [];
      });
      setCameraError(false);
    }

    return () => {
      active = false;
      document.removeEventListener("keydown", handleKeyDown);
      stopStream();
      if (open && previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
    };
  }, [open, onClose, stopStream, clearPages]);

  if (!open) return null;

  const handleCapturePage = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setCapturedPages((prev) => [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, url, blob },
        ]);
      },
      "image/jpeg",
      0.92
    );
  };

  const handleRemovePage = (id: string) => {
    setCapturedPages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleUploadAllPages = () => {
    if (capturedPages.length === 0) return;
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19);
    const files = capturedPages.map(
      (p, idx) =>
        new File([p.blob], `physical_doc_${timestamp}_page_${idx + 1}.jpg`, {
          type: "image/jpeg",
        })
    );
    onCaptureFiles(files);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141923]/60 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EAE8E1] px-5 py-4">
          <div>
            <h2
              id="camera-modal-title"
              className="font-serif-display text-xl font-semibold text-[#141923]"
            >
              {t.cameraModalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#525A65]">{t.cameraSubtitle}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E3DC] p-1.5 text-[#374151] hover:bg-[#F3F1EB] hover:text-[#141923] cursor-pointer"
            aria-label={t.cancelBtn}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          {cameraError ? (
            <div className="rounded-xl border border-amber-200 bg-[#FFFBEB] p-6 text-center">
              <Camera
                size={32}
                className="mx-auto text-amber-700"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm text-[#78350F]">
                {t.cameraUnavailable}
              </p>
              <input
                ref={fallbackInputRef}
                type="file"
                multiple
                accept="image/*"
                capture="environment"
                aria-label={t.pickPhotoFallback}
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files
                    ? Array.from(e.target.files)
                    : [];
                  if (files.length > 0) {
                    onCaptureFiles(files);
                    onClose();
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fallbackInputRef.current?.click()}
                className="btn-navy mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium cursor-pointer"
              >
                <Upload size={14} aria-hidden="true" />
                <span>{t.pickPhotoFallback}</span>
              </button>
            </div>
          ) : (
            <div>
              <div className="overflow-hidden rounded-xl border border-[#E5E3DC] bg-[#141923]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  aria-label={cameraPreviewAria}
                  className="max-h-[340px] w-full object-cover"
                />
              </div>

              {/* Multi-page captured thumbnails */}
              {capturedPages.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono-label text-xs font-medium text-[#182D4F]">
                      {t.pagesCapturedLabel(capturedPages.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCapturedPages((prev) => {
                          clearPages(prev);
                          return [];
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                    >
                      <Trash2 size={12} aria-hidden="true" />
                      <span>{t.clearAllPagesBtn}</span>
                    </button>
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {capturedPages.map((pg, idx) => (
                      <div
                        key={pg.id}
                        className="relative shrink-0 overflow-hidden rounded-lg border border-[#DCD9D0] bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pg.url}
                          alt={`Page ${idx + 1}`}
                          className="h-20 w-16 object-cover"
                        />
                        <span className="absolute bottom-0 inset-x-0 bg-[#141923]/80 py-0.5 text-center font-mono-label text-[0.62rem] text-white">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePage(pg.id)}
                          className="absolute top-1 right-1 rounded-full bg-white/90 p-0.5 text-red-700 shadow hover:bg-white cursor-pointer"
                          aria-label={`Remove page ${idx + 1}`}
                        >
                          <X size={11} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-outline rounded-lg px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCapturePage}
                    className="btn-outline inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer"
                  >
                    <Camera size={15} aria-hidden="true" />
                    <span>{t.captureBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={capturedPages.length === 0}
                    onClick={handleUploadAllPages}
                    className="btn-navy inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs sm:text-sm font-medium cursor-pointer"
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>{t.uploadPagesBtn(capturedPages.length)}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>
    </div>
  );
}
