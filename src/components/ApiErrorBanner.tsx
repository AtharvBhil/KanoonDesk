"use client";

import React from "react";
import { KeyRound, AlertCircle } from "lucide-react";
import type { UIStrings } from "@/lib/i18n";

interface ApiErrorBannerProps {
  error: string | null;
  requiresApiKey?: boolean;
  t: UIStrings["errors"];
  onOpenSettings: () => void;
  onDismiss?: () => void;
}

export default function ApiErrorBanner({
  error,
  requiresApiKey,
  t,
  onOpenSettings,
  onDismiss,
}: ApiErrorBannerProps) {
  if (!error) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-[#FFFBEB] px-4 py-3 text-sm text-[#78350F]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          size={17}
          className="mt-0.5 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <span>{error}</span>
      </div>
      <div className="flex items-center gap-2">
        {requiresApiKey && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="btn-navy inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <KeyRound size={13} aria-hidden="true" />
            {t.addKeyBtn}
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="btn-outline rounded-lg px-2.5 py-1 text-xs cursor-pointer"
          >
            {t.dismissBtn}
          </button>
        )}
      </div>
    </div>
  );
}
