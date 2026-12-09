"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  Scale,
  Settings,
  ArrowRight,
  RotateCcw,
  Save,
  ExternalLink,
  Check,
  Languages,
} from "lucide-react";
import type { GeminiModelInfo } from "@/lib/gemini_engine";
import type { AppLanguage, UIStrings } from "@/lib/i18n";

interface NavbarProps {
  selectedLanguage: AppLanguage;
  languages: Record<string, string>;
  onLanguageChange: (lang: AppLanguage) => void;
  t: UIStrings["navbar"];
  appLanguageAria?: string;
  showKeyAria?: string;
  hideKeyAria?: string;
  models: GeminiModelInfo[];
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  userApiKey: string;
  onApiKeyChange: (key: string) => void;
  hasServerKey: boolean;
  onSaveKeyToServer: () => Promise<boolean>;
  onClearServerKey: () => Promise<void>;
  onResetSession: () => void;
  settingsOpen: boolean;
  setSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function Navbar({
  selectedLanguage,
  languages,
  onLanguageChange,
  t,
  appLanguageAria = "App language",
  showKeyAria = "Show API key",
  hideKeyAria = "Hide API key",
  models,
  selectedModel,
  onModelChange,
  userApiKey,
  onApiKeyChange,
  hasServerKey,
  onSaveKeyToServer,
  onClearServerKey,
  onResetSession,
  settingsOpen,
  setSettingsOpen,
}: NavbarProps) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [savingServer, setSavingServer] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        settingsRef.current &&
        !settingsRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSettingsOpen(false);
        settingsTriggerRef.current?.focus();
      }
    }
    if (settingsOpen) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [settingsOpen, setSettingsOpen]);

  const activeModelObj =
    models.find((m) => m.id === selectedModel) ?? models[0];
  const isApiReady = Boolean(userApiKey.trim()) || hasServerKey;

  const handleSavePermanent = async () => {
    if (!userApiKey.trim()) return;
    setSavingServer(true);
    setSavedBanner(null);
    const ok = await onSaveKeyToServer();
    setSavingServer(false);
    setSavedBanner(ok ? t.savedToast : t.saveFailedToast);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E3DC] bg-[#F7F6F2]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-5 py-3.5">
        {/* Left Brand Lockup */}
        <div className="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C59B27]/65 bg-gradient-to-br from-[#1E365F] to-[#10203A] text-white shadow-sm"
          >
            <Scale size={18} strokeWidth={2} />
          </div>
          <span className="font-serif-display text-[1.28rem] font-semibold tracking-tight text-[#141923]">
            KanoonDesk
          </span>
        </div>

        {/* Right Controls: 12-Language Selector + API Settings */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD9D0] bg-white px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <Languages
              size={14}
              className="shrink-0 text-[#182D4F]"
              aria-hidden="true"
            />
            <label htmlFor="kanoondesk-app-language" className="sr-only">
              {appLanguageAria}
            </label>
            <select
              id="kanoondesk-app-language"
              aria-label={appLanguageAria}
              value={selectedLanguage}
              onChange={(e) => onLanguageChange(e.target.value as AppLanguage)}
              className="max-w-[165px] cursor-pointer bg-transparent text-xs font-medium text-[#141923]"
            >
              {Object.entries(languages).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative" ref={settingsRef}>
            <button
              ref={settingsTriggerRef}
              type="button"
              aria-expanded={settingsOpen}
              aria-controls="api-settings-popover"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-[0.83rem] font-medium transition-colors cursor-pointer ${
                isApiReady
                  ? "border-[#DCD9D0] bg-white text-[#141923] hover:bg-[#F3F1EB]"
                  : "border-[#D97706]/45 bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]"
              }`}
            >
              <Settings
                size={14}
                className="text-[#4B5563]"
                aria-hidden="true"
              />
              <span>{isApiReady ? t.apiSettings : t.configureApiKey}</span>
              <ArrowRight
                size={13}
                className="text-[#525A65]"
                aria-hidden="true"
              />
            </button>

            {settingsOpen && (
              <div
                id="api-settings-popover"
                role="dialog"
                aria-label={t.apiConfigTitle}
                className="absolute right-0 z-50 mt-2 w-[340px] sm:w-[390px] rounded-xl border border-[#E5E3DC] bg-white p-5 shadow-[0_20px_48px_-12px_rgba(15,23,42,0.16)]"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-display text-lg font-semibold text-[#141923]">
                    {t.apiConfigTitle}
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono-label text-[0.68rem] uppercase ${
                      isApiReady
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    {isApiReady ? t.connected : t.keyNeeded}
                  </span>
                </div>

                <p className="mt-1 text-xs text-[#525A65]">{t.keyHelp}</p>

                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#182D4F] hover:underline underline-offset-4"
                >
                  <span>{t.getFreeKey}</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>

                <label
                  htmlFor="kanoondesk-api-key-input"
                  className="mt-4 block font-mono-label text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
                >
                  {t.apiKeyLabel}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="kanoondesk-api-key-input"
                    type={showApiKey ? "text" : "password"}
                    value={userApiKey}
                    onChange={(e) => {
                      setSavedBanner(null);
                      onApiKeyChange(e.target.value);
                    }}
                    placeholder={hasServerKey ? t.placeholderSaved : "AIzaSy..."}
                    className="w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] py-2 pr-9 pl-3 text-xs text-[#141923] placeholder:text-[#525A65] focus:border-[#182D4F] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((p) => !p)}
                    className="absolute inset-y-0 right-2.5 flex items-center text-[#525A65] hover:text-[#141923] cursor-pointer"
                    aria-label={showApiKey ? hideKeyAria : showKeyAria}
                    aria-pressed={showApiKey}
                  >
                    {showApiKey ? (
                      <EyeOff size={14} aria-hidden="true" />
                    ) : (
                      <Eye size={14} aria-hidden="true" />
                    )}
                  </button>
                </div>

                {userApiKey.trim() && !userApiKey.trim().startsWith("AIza") && (
                  <p className="mt-1.5 text-[0.72rem] text-amber-800">
                    {t.keyPrefixHint}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap gap-2">
                  {userApiKey.trim() && (
                    <button
                      type="button"
                      disabled={savingServer}
                      onClick={handleSavePermanent}
                      className="btn-navy inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-medium cursor-pointer"
                    >
                      <Save size={13} aria-hidden="true" />
                      <span>{savingServer ? t.saving : t.savePermanent}</span>
                    </button>
                  )}

                  {(userApiKey.trim() || hasServerKey) && (
                    <button
                      type="button"
                      onClick={async () => {
                        setSavedBanner(null);
                        await onClearServerKey();
                      }}
                      className="btn-outline inline-flex items-center justify-center rounded-lg px-3 py-2 text-xs font-medium text-red-700 cursor-pointer"
                    >
                      {t.clearKey}
                    </button>
                  )}
                </div>

                {savedBanner && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mt-2 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[0.72rem] text-emerald-900"
                  >
                    <Check size={13} aria-hidden="true" />
                    <span>{savedBanner}</span>
                  </div>
                )}

                <label
                  htmlFor="kanoondesk-model-select"
                  className="mt-4 block font-mono-label text-[0.7rem] font-medium tracking-wider text-[#525A65] uppercase"
                >
                  {t.modelLabel}
                </label>
                <select
                  id="kanoondesk-model-select"
                  value={selectedModel}
                  onChange={(e) => onModelChange(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-[#F9F8F5] px-3 py-2 text-xs font-medium text-[#141923] focus:border-[#182D4F] focus:bg-white"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.badge}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-[#525A65] leading-relaxed">
                  {activeModelObj?.description}
                </p>

                <hr className="my-4 border-[#EAE8E1]" />

                <button
                  type="button"
                  onClick={onResetSession}
                  className="btn-outline inline-flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  {t.resetSession}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
