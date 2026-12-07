"use client";

import React from "react";
import { Languages, Loader2 } from "lucide-react";
import type { AppLanguage } from "@/lib/i18n";

interface LanguageTranslateBarProps {
  id: string;
  targetLang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  languages: Record<string, string>;
  translateLabel?: string;
  buttonLabel: string;
  loading: boolean;
  onTranslate: () => void;
}

export default function LanguageTranslateBar({
  id,
  targetLang,
  onChangeLang,
  languages,
  translateLabel = "Target Language",
  buttonLabel,
  loading,
  onTranslate,
}: LanguageTranslateBarProps) {
  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#DCD9D0] bg-[#FAF9F6] p-1">
      <select
        id={id}
        aria-label={translateLabel}
        value={targetLang}
        onChange={(e) => onChangeLang(e.target.value as AppLanguage)}
        className="rounded-md border border-[#DCD9D0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141923]"
      >
        {Object.entries(languages).map(([code, label]) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={loading}
        aria-busy={loading}
        onClick={onTranslate}
        className="btn-navy inline-flex h-[32px] items-center gap-1.5 rounded-md px-3.5 text-xs font-medium cursor-pointer"
      >
        {loading ? (
          <Loader2 size={13} className="animate-spin" aria-hidden="true" />
        ) : (
          <Languages size={13} aria-hidden="true" />
        )}
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
}
