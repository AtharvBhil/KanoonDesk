"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ShieldCheck } from "lucide-react";
import Navbar from "./Navbar";
import OnboardingGuide from "./OnboardingGuide";
import DocumentWorkspace from "./DocumentWorkspace";
import SimplifierTab from "./SimplifierTab";
import ErrorBoundary from "./ErrorBoundary";
import { getNoticeDefaults } from "@/lib/notice_defaults";
import {
  LEGAL_JARGON_DICT,
  type CitizenScenario,
  type JargonEntry,
} from "@/lib/legal_knowledge";
import type { ChatMessage, GeminiModelInfo } from "@/lib/gemini_engine";
import {
  UI_TRANSLATIONS_BASE,
  getSyncUiTranslations,
  loadUiTranslations,
  isValidAppLanguage,
  type AppLanguage,
  type UIStrings,
} from "@/lib/i18n";
import {
  EN_LOCALIZED_EXTRAS,
  getSyncLocalizedExtras,
  loadLocalizedExtras,
  type LocalizedExtras,
} from "@/lib/i18n_extras";

const QnaTab = dynamic(() => import("./QnaTab"));
const ScenarioTab = dynamic(() => import("./ScenarioTab"));
const NoticeTab = dynamic(() => import("./NoticeTab"));

export interface InitialAppProps {
  scenarios: CitizenScenario[];
  jargon?: JargonEntry[];
  models: GeminiModelInfo[];
  languages: Record<string, string>;
  disclaimer: string;
  hasServerKey: boolean;
}

type MainTab = "simplifier" | "qna" | "scenario" | "notice";

interface ApiErrorState {
  message: string;
  requiresApiKey?: boolean;
}

const REQUEST_TIMEOUT_MS = 180_000;

function makeInitialGreeting(
  strings: UIStrings,
  docTitle: string,
  lang: AppLanguage
): ChatMessage {
  const content = docTitle
    ? strings.qna.initialGreetingWithDoc(docTitle, strings.footer.disclaimer)
    : strings.qna.initialGreetingNoDoc(strings.footer.disclaimer);
  return { role: "assistant", content, outputLang: lang };
}

export default function LegalAssistantApp({
  scenarios,
  jargon = LEGAL_JARGON_DICT,
  models,
  languages,
  hasServerKey,
}: InitialAppProps) {
  const [activeDocTitle, setActiveDocTitle] = useState("");
  const [activeDocText, setActiveDocText] = useState("");
  const [activeDocUnrelated, setActiveDocUnrelated] = useState(false);

  const [selectedLanguage, setSelectedLanguage] = useState<AppLanguage>("en");
  const [t, setT] = useState<UIStrings>(UI_TRANSLATIONS_BASE.en);
  const [extras, setExtras] = useState<LocalizedExtras>(EN_LOCALIZED_EXTRAS);

  const [selectedModel, setSelectedModel] = useState(
    models[0]?.id ?? "gemini-3.5-flash-lite"
  );
  const [userApiKey, setUserApiKey] = useState("");
  const [serverKeySaved, setServerKeySaved] = useState(hasServerKey);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const tabButtonRefs = useRef<Record<MainTab, HTMLButtonElement | null>>({
    simplifier: null,
    qna: null,
    scenario: null,
    notice: null,
  });

  const [activeTab, setActiveTab] = useState<MainTab>("simplifier");

  // Tab 1: Simplifier
  const [simplificationText, setSimplificationText] = useState<string | null>(
    null
  );
  const [simplificationLang, setSimplificationLang] =
    useState<AppLanguage>("en");
  const [translatedSimplification, setTranslatedSimplification] = useState<{
    lang: AppLanguage;
    text: string;
  } | null>(null);
  const [simplifyLoading, setSimplifyLoading] = useState(false);
  const [translateSummaryLoading, setTranslateSummaryLoading] = useState(false);
  const [simplifyError, setSimplifyError] = useState<ApiErrorState | null>(
    null
  );

  // Tab 2: Q&A
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => [
    makeInitialGreeting(UI_TRANSLATIONS_BASE.en, "", "en"),
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [translateChatLoading, setTranslateChatLoading] = useState(false);
  const [qnaError, setQnaError] = useState<ApiErrorState | null>(null);

  // Tab 3: Scenario
  const [scenarioMode, setScenarioMode] = useState<"preset" | "custom">(
    "preset"
  );
  const [selectedScenarioId, setSelectedScenarioId] = useState(
    scenarios[0]?.id ?? "deposit_refund"
  );
  const [customProblemText, setCustomProblemText] = useState("");
  const [scenarioWarning, setScenarioWarning] = useState<string | null>(null);
  const [scenarioText, setScenarioText] = useState<string | null>(null);
  const [scenarioLang, setScenarioLang] = useState<AppLanguage>("en");
  const [translatedScenario, setTranslatedScenario] = useState<{
    lang: AppLanguage;
    text: string;
  } | null>(null);
  const [scenarioLoading, setScenarioLoading] = useState(false);
  const [translateScenarioLoading, setTranslateScenarioLoading] =
    useState(false);
  const [scenarioError, setScenarioError] = useState<ApiErrorState | null>(
    null
  );

  // Tab 4: Legal Notice
  const initialScenarioId = scenarios[0]?.id ?? "deposit_refund";
  const initialDefaults = getNoticeDefaults(initialScenarioId);
  const [noticeDirty, setNoticeDirty] = useState(false);
  const [noticeMatter, setNoticeMatter] = useState(initialDefaults.matter);
  const [senderInfo, setSenderInfo] = useState(
    EN_LOCALIZED_EXTRAS.noticeDefaults.sender
  );
  const [recipientInfo, setRecipientInfo] = useState(
    EN_LOCALIZED_EXTRAS.noticeDefaults.recipient
  );
  const [claimAmt, setClaimAmt] = useState(initialDefaults.amount);
  const [factsInput, setFactsInput] = useState(initialDefaults.facts);
  const [demandsInput, setDemandsInput] = useState(initialDefaults.demands);
  const [legalNoticeDraft, setLegalNoticeDraft] = useState<string | null>(null);
  const [noticeLang, setNoticeLang] = useState<AppLanguage>("en");
  const [translatedNotice, setTranslatedNotice] = useState<{
    lang: AppLanguage;
    text: string;
  } | null>(null);
  const [noticeLoading, setNoticeLoading] = useState(false);
  const [translateNoticeLoading, setTranslateNoticeLoading] = useState(false);
  const [noticeError, setNoticeError] = useState<ApiErrorState | null>(null);

  const [pdfDownloadingKey, setPdfDownloadingKey] = useState<string | null>(
    null
  );

  const applyNoticeDefaultsForLocale = useCallback(
    (
      nextExtras: LocalizedExtras,
      scenarioId: string,
      forceApply: boolean
    ) => {
      if (!forceApply) return;
      const localized =
        nextExtras.noticeDefaults.byScenario[scenarioId] ??
        nextExtras.noticeDefaults.byScenario.deposit_refund ??
        getNoticeDefaults(scenarioId);
      setNoticeMatter(localized.matter);
      setClaimAmt(localized.amount);
      setFactsInput(localized.facts);
      setDemandsInput(localized.demands);
      setSenderInfo(nextExtras.noticeDefaults.sender);
      setRecipientInfo(nextExtras.noticeDefaults.recipient);
    },
    []
  );

  const applyLanguageBundles = useCallback(
    async (
      lang: AppLanguage,
      docTitle: string,
      scenarioId: string,
      shouldUpdateNoticeDefaults: boolean
    ) => {
      const [loadedStrings, loadedExtras] = await Promise.all([
        loadUiTranslations(lang),
        loadLocalizedExtras(lang),
      ]);
      setT(loadedStrings);
      setExtras(loadedExtras);
      setChatHistory((prev) =>
        prev.length <= 1 && prev[0]?.role === "assistant"
          ? [makeInitialGreeting(loadedStrings, docTitle, lang)]
          : prev
      );
      applyNoticeDefaultsForLocale(
        loadedExtras,
        scenarioId,
        shouldUpdateNoticeDefaults
      );
    },
    [applyNoticeDefaultsForLocale]
  );

  useEffect(() => {
    try {
      const savedKey = localStorage.getItem("kanoondesk_gemini_api_key");
      if (savedKey) setUserApiKey(savedKey);
      const savedModel = localStorage.getItem("kanoondesk_gemini_model");
      if (savedModel && models.some((m) => m.id === savedModel)) {
        setSelectedModel(savedModel);
      }
      const savedLang = localStorage.getItem("kanoondesk_language");
      if (savedLang && isValidAppLanguage(savedLang)) {
        setSelectedLanguage(savedLang);
        void applyLanguageBundles(savedLang, "", initialScenarioId, true);
      }
    } catch {
      // ignore storage errors
    }
  }, [models, initialScenarioId, applyLanguageBundles]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = selectedLanguage;
      const skipEl = document.querySelector(".skip-link");
      if (skipEl) {
        skipEl.textContent = extras.ui.skipToContent;
      }
    }
  }, [selectedLanguage, extras.ui.skipToContent]);

  const handleApiKeyChange = (key: string) => {
    setUserApiKey(key);
    try {
      if (key.trim()) {
        localStorage.setItem("kanoondesk_gemini_api_key", key.trim());
      } else {
        localStorage.removeItem("kanoondesk_gemini_api_key");
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId);
    try {
      localStorage.setItem("kanoondesk_gemini_model", modelId);
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveKeyToServer = async (): Promise<boolean> => {
    if (!userApiKey.trim()) return false;
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: userApiKey.trim() }),
      });
      if (!res.ok) return false;
      setServerKeySaved(true);
      return true;
    } catch {
      return false;
    }
  };

  const handleClearServerKey = async (): Promise<void> => {
    handleApiKeyChange("");
    try {
      await fetch("/api/config", { method: "DELETE" });
    } catch {
      // ignore network error
    }
    setServerKeySaved(false);
  };

  const wordCount = activeDocText.trim()
    ? activeDocText.trim().split(/\s+/).length
    : 0;
  const isApiReady = Boolean(userApiKey.trim()) || serverKeySaved;
  const activeModelObj =
    models.find((m) => m.id === selectedModel) ?? models[0];

  const handleLanguageChange = (lang: AppLanguage) => {
    setSelectedLanguage(lang);
    try {
      localStorage.setItem("kanoondesk_language", lang);
    } catch {
      // ignore storage errors
    }
    const syncStrings = getSyncUiTranslations(lang);
    const syncExtras = getSyncLocalizedExtras(lang);
    if (lang === "en") {
      setT(syncStrings);
      setExtras(syncExtras);
      setChatHistory((prev) =>
        prev.length <= 1 && prev[0]?.role === "assistant"
          ? [makeInitialGreeting(syncStrings, activeDocTitle, lang)]
          : prev
      );
      applyNoticeDefaultsForLocale(
        syncExtras,
        selectedScenarioId,
        !noticeDirty
      );
    } else {
      void applyLanguageBundles(
        lang,
        activeDocTitle,
        selectedScenarioId,
        !noticeDirty
      );
    }
  };

  const handleDocumentActivated = (
    title: string,
    text: string,
    isUnrelated = false
  ) => {
    setActiveDocTitle(title);
    setActiveDocText(text);
    setActiveDocUnrelated(isUnrelated);
    setSimplificationText(null);
    setTranslatedSimplification(null);
    setChatHistory((prev) =>
      prev.length <= 1 && prev[0]?.role === "assistant"
        ? [makeInitialGreeting(t, title, selectedLanguage)]
        : prev
    );
  };

  const handleResetSession = () => {
    setChatHistory([makeInitialGreeting(t, activeDocTitle, selectedLanguage)]);
    setSimplificationText(null);
    setScenarioText(null);
    setLegalNoticeDraft(null);
    setTranslatedSimplification(null);
    setTranslatedScenario(null);
    setTranslatedNotice(null);
    setSimplifyError(null);
    setQnaError(null);
    setScenarioError(null);
    setNoticeError(null);
    setSettingsOpen(false);
  };

  const handleScenarioSelectionChange = (newId: string) => {
    setSelectedScenarioId(newId);
    setNoticeDirty(false);
    applyNoticeDefaultsForLocale(extras, newId, true);
  };

  const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);

  const downloadPdf = useCallback(
    async (
      key: string,
      content: string,
      title: string,
      docType: "summary" | "notice" | "scenario" | "chat",
      language: string,
      fileName: string
    ) => {
      setPdfDownloadingKey(key);
      try {
        const res = await fetch("/api/pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, title, docType, language, fileName }),
        });
        if (!res.ok) throw new Error("PDF generation failed");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } finally {
        setPdfDownloadingKey(null);
      }
    },
    []
  );

  /**
   * Shared API POST runner with timeout, consistent error reporting, and loading flags.
   */
  const executeApiPost = async <
    T extends { success?: boolean; error?: string; requiresApiKey?: boolean },
  >(
    url: string,
    payload: unknown,
    opts: {
      setLoading: (v: boolean) => void;
      setError: (err: ApiErrorState | null) => void;
      fallbackError: string;
      timeoutMessage?: string;
      onSuccess: (data: T) => void;
      onFailure?: () => void;
    }
  ) => {
    opts.setLoading(true);
    opts.setError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = (await res.json()) as T;
      if (!res.ok || !data.success) {
        opts.onFailure?.();
        opts.setError({
          message: data.error || opts.fallbackError,
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      opts.onSuccess(data);
    } catch (err) {
      opts.onFailure?.();
      const isAbort = err instanceof Error && err.name === "AbortError";
      opts.setError({
        message: isAbort
          ? opts.timeoutMessage || extras.ui.timeoutError
          : err instanceof Error
            ? err.message
            : extras.ui.networkError,
      });
    } finally {
      clearTimeout(timer);
      opts.setLoading(false);
    }
  };

  // Tab 1 Handlers (Generates directly in selectedLanguage)
  const handleSimplify = async () => {
    if (!activeDocText.trim()) return;
    const outputLanguage = selectedLanguage;
    await executeApiPost<{
      success?: boolean;
      text: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/simplify",
      {
        documentText: activeDocText,
        targetLanguage: outputLanguage,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setSimplifyLoading,
        setError: setSimplifyError,
        fallbackError: extras.ui.simplifyFailed,
        onSuccess: (data) => {
          setSimplificationText(data.text);
          setSimplificationLang(outputLanguage);
          setTranslatedSimplification(null);
        },
      }
    );
  };

  const handleTranslateSummary = async (targetLang: AppLanguage) => {
    if (!simplificationText) return;
    await executeApiPost<{
      success?: boolean;
      translated_text: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/translate",
      {
        text: simplificationText,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setTranslateSummaryLoading,
        setError: setSimplifyError,
        fallbackError: extras.ui.translateFailed,
        onSuccess: (data) => {
          setTranslatedSimplification({
            lang: targetLang,
            text: data.translated_text,
          });
        },
      }
    );
  };

  // Tab 2 Handlers (Accepts any input language; replies in selectedLanguage)
  const sendLegalQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || chatLoading) return;
    const outputLanguage = selectedLanguage;
    const previousHistory = chatHistory;
    const updatedHistory: ChatMessage[] = [
      ...chatHistory,
      { role: "user", content: trimmed },
    ];
    setChatHistory(updatedHistory);
    setChatInput("");

    await executeApiPost<{
      success?: boolean;
      answer: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/qna",
      {
        userQuery: trimmed,
        documentContext: activeDocText,
        chatHistory: updatedHistory,
        targetLanguage: outputLanguage,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setChatLoading,
        setError: setQnaError,
        fallbackError: extras.ui.qnaFailed,
        onFailure: () => {
          setChatHistory(previousHistory);
          setChatInput(trimmed);
        },
        onSuccess: (data) => {
          setChatHistory((prev) => [
            ...prev,
            {
              role: "assistant",
              content: data.answer,
              outputLang: outputLanguage,
            },
          ]);
        },
      }
    );
  };

  const handleTranslateLatestChat = async (targetLang: AppLanguage) => {
    let targetIdx = -1;
    for (let i = chatHistory.length - 1; i >= 0; i--) {
      if (chatHistory[i].role === "assistant") {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) return;

    await executeApiPost<{
      success?: boolean;
      translated_text: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/translate",
      {
        text: chatHistory[targetIdx].content,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setTranslateChatLoading,
        setError: setQnaError,
        fallbackError: extras.ui.translateFailed,
        onSuccess: (data) => {
          setChatHistory((prev) =>
            prev.map((m, idx) =>
              idx === targetIdx
                ? {
                    ...m,
                    translated: data.translated_text,
                    translatedLang: targetLang,
                  }
                : m
            )
          );
        },
      }
    );
  };

  // Tab 3 Handlers (Generates directly in selectedLanguage)
  const handleRunScenario = async (description: string) => {
    if (!description.trim()) {
      setScenarioWarning(t.scenario.emptyWarning);
      return;
    }
    setScenarioWarning(null);
    const outputLanguage = selectedLanguage;
    await executeApiPost<{
      success?: boolean;
      text: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/scenario",
      {
        problemDescription: description,
        targetLanguage: outputLanguage,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setScenarioLoading,
        setError: setScenarioError,
        fallbackError: extras.ui.scenarioFailed,
        onSuccess: (data) => {
          setScenarioText(data.text);
          setScenarioLang(outputLanguage);
          setTranslatedScenario(null);
        },
      }
    );
  };

  const handleTranslateScenario = async (targetLang: AppLanguage) => {
    if (!scenarioText) return;
    await executeApiPost<{
      success?: boolean;
      translated_text: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/translate",
      {
        text: scenarioText,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setTranslateScenarioLoading,
        setError: setScenarioError,
        fallbackError: extras.ui.translateFailed,
        onSuccess: (data) => {
          setTranslatedScenario({
            lang: targetLang,
            text: data.translated_text,
          });
        },
      }
    );
  };

  // Tab 4 Handlers (Drafts directly in selectedLanguage)
  const handleGenerateNotice = async () => {
    const outputLanguage = selectedLanguage;
    await executeApiPost<{
      success?: boolean;
      notice_text: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/notice",
      {
        scenarioTitle: noticeMatter,
        senderName: senderInfo,
        recipientName: recipientInfo,
        claimAmount: claimAmt,
        factsSummary: factsInput,
        demands: demandsInput,
        targetLanguage: outputLanguage,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setNoticeLoading,
        setError: setNoticeError,
        fallbackError: extras.ui.noticeFailed,
        onSuccess: (data) => {
          setLegalNoticeDraft(data.notice_text);
          setNoticeLang(outputLanguage);
          setTranslatedNotice(null);
        },
      }
    );
  };

  const handleTranslateNotice = async (targetLang: AppLanguage) => {
    if (!legalNoticeDraft) return;
    await executeApiPost<{
      success?: boolean;
      translated_text: string;
      error?: string;
      requiresApiKey?: boolean;
    }>(
      "/api/translate",
      {
        text: legalNoticeDraft,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setTranslateNoticeLoading,
        setError: setNoticeError,
        fallbackError: extras.ui.translateFailed,
        onSuccess: (data) => {
          setTranslatedNotice({
            lang: targetLang,
            text: data.translated_text,
          });
        },
      }
    );
  };

  const workflowTabs: Array<{ id: MainTab; step: string; title: string }> = [
    {
      id: "simplifier",
      step: t.hero.tabs.simplifier.step,
      title: t.hero.tabs.simplifier.title,
    },
    {
      id: "qna",
      step: t.hero.tabs.qna.step,
      title: t.hero.tabs.qna.title,
    },
    {
      id: "scenario",
      step: t.hero.tabs.scenario.step,
      title: t.hero.tabs.scenario.title,
    },
    {
      id: "notice",
      step: t.hero.tabs.notice.step,
      title: t.hero.tabs.notice.title,
    },
  ];

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    const count = workflowTabs.length;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (currentIndex + 1) % count;
    else if (e.key === "ArrowLeft") nextIdx = (currentIndex - 1 + count) % count;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = count - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = workflowTabs[nextIdx];
      setActiveTab(nextTab.id);
      tabButtonRefs.current[nextTab.id]?.focus();
    }
  };

  return (
    <>
      <Navbar
        selectedLanguage={selectedLanguage}
        languages={languages}
        onLanguageChange={handleLanguageChange}
        t={t.navbar}
        appLanguageAria={extras.ui.appLanguageAria}
        showKeyAria={extras.ui.showKeyAria}
        hideKeyAria={extras.ui.hideKeyAria}
        models={models}
        selectedModel={selectedModel}
        onModelChange={handleModelChange}
        userApiKey={userApiKey}
        onApiKeyChange={handleApiKeyChange}
        hasServerKey={serverKeySaved}
        onSaveKeyToServer={handleSaveKeyToServer}
        onClearServerKey={handleClearServerKey}
        onResetSession={handleResetSession}
        settingsOpen={settingsOpen}
        setSettingsOpen={setSettingsOpen}
      />

      <main
        id="main-content"
        dir={selectedLanguage === "ur" ? "rtl" : "ltr"}
        className="mx-auto max-w-[1160px] px-5 pt-10 pb-16"
      >
        {/* ===================================================================
            EDITORIAL HERO SECTION
           =================================================================== */}
        <section className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-md border border-[#E0DDD5] bg-white px-3 py-1 font-mono-label text-[0.7rem] font-medium tracking-[0.08em] text-[#374151] uppercase shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <ShieldCheck
                size={13}
                className="text-[#182D4F]"
                aria-hidden="true"
              />
              {t.hero.eyebrow}
            </span>

            {isApiReady ? (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono-label text-[0.7rem] font-medium text-emerald-900">
                {t.hero.apiReady} • {activeModelObj?.label ?? selectedModel}
              </span>
            ) : (
              <button
                type="button"
                onClick={handleOpenSettings}
                className="rounded-full border border-amber-300 bg-[#FFFBEB] px-3 py-1 font-mono-label text-[0.7rem] font-medium text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
              >
                {t.hero.apiRequiredCta}
              </button>
            )}
          </div>

          <h1 className="font-serif-display mt-5 max-w-3xl text-[2.35rem] sm:text-[3.2rem] font-normal leading-[1.08] tracking-[-0.025em] text-[#141923]">
            {t.hero.headlineLine1}
            <br />
            {t.hero.headlineLine2}
          </h1>

          <p className="mt-4 max-w-2xl text-[0.98rem] leading-[1.65] text-[#374151]">
            {t.hero.subtitle}
          </p>

          {/* 4-Column Numbered Editorial Workflow Strip */}
          <div
            role="tablist"
            aria-label={extras.ui.tablistAria}
            className="mt-8 grid grid-cols-2 gap-4 border-t border-b border-[#E5E3DC] pt-5 sm:grid-cols-4"
          >
            {workflowTabs.map((tab, idx) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  ref={(el) => {
                    tabButtonRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  onClick={() => setActiveTab(tab.id)}
                  className={`group relative -mb-px pb-3.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "border-b-2 border-[#182D4F]"
                      : "border-b-2 border-transparent hover:border-[#C7C3B8]"
                  }`}
                >
                  <div
                    className={`font-mono-label text-[0.68rem] font-medium tracking-[0.06em] uppercase ${
                      isSelected
                        ? "text-[#182D4F]"
                        : "text-[#525A65] group-hover:text-[#374151]"
                    }`}
                  >
                    {tab.step}
                  </div>
                  <div
                    className={`mt-1 text-[0.95rem] font-semibold ${
                      isSelected
                        ? "text-[#141923]"
                        : "text-[#374151] group-hover:text-[#141923]"
                    }`}
                  >
                    {tab.title}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <OnboardingGuide
          t={t.guide}
          jargon={jargon}
          glossaryUi={extras.glossary}
        />

        {(activeTab === "simplifier" || activeTab === "qna") && (
          <DocumentWorkspace
            activeDocTitle={activeDocTitle}
            activeDocUnrelated={activeDocUnrelated}
            wordCount={wordCount}
            userApiKey={userApiKey}
            selectedModel={selectedModel}
            t={t.workspace}
            tErrors={t.errors}
            uiExtra={extras.ui}
            onOpenSettings={handleOpenSettings}
            onDocumentActivated={handleDocumentActivated}
          />
        )}

        <ErrorBoundary
          title={extras.ui.errorBoundaryTitle}
          body={extras.ui.errorBoundaryBody}
          reloadLabel={extras.ui.errorBoundaryReload}
        >
          <div
            role="tabpanel"
            id={`panel-${activeTab}`}
            aria-labelledby={`tab-${activeTab}`}
          >
            {activeTab === "simplifier" && (
              <SimplifierTab
                activeDocTitle={activeDocTitle}
                activeDocUnrelated={activeDocUnrelated}
                wordCount={wordCount}
                selectedLanguage={selectedLanguage}
                languages={languages}
                userApiKey={userApiKey}
                t={t.simplifier}
                tTts={t.tts}
                tErrors={t.errors}
                uiExtra={extras.ui}
                simplificationText={simplificationText}
                simplificationLang={simplificationLang}
                translatedSimplification={translatedSimplification}
                simplifyLoading={simplifyLoading}
                translateLoading={translateSummaryLoading}
                pdfDownloadingKey={pdfDownloadingKey}
                apiError={simplifyError}
                onDismissError={() => setSimplifyError(null)}
                onReportError={(err) => setSimplifyError(err)}
                onOpenSettings={handleOpenSettings}
                onSimplify={handleSimplify}
                onTranslate={handleTranslateSummary}
                onDownloadPdf={downloadPdf}
              />
            )}

            {activeTab === "qna" && (
              <QnaTab
                hasActiveDoc={Boolean(activeDocTitle)}
                chatHistory={chatHistory}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatLoading={chatLoading}
                translateLoading={translateChatLoading}
                selectedLanguage={selectedLanguage}
                languages={languages}
                userApiKey={userApiKey}
                t={t.qna}
                tTts={t.tts}
                tErrors={t.errors}
                uiExtra={extras.ui}
                pdfDownloadingKey={pdfDownloadingKey}
                apiError={qnaError}
                onDismissError={() => setQnaError(null)}
                onReportError={(err) => setQnaError(err)}
                onOpenSettings={handleOpenSettings}
                onSendQuery={sendLegalQuery}
                onTranslateLatest={handleTranslateLatestChat}
                onDownloadPdf={downloadPdf}
              />
            )}

            {activeTab === "scenario" && (
              <ScenarioTab
                scenarios={scenarios}
                localizedScenarios={extras.scenarios}
                scenarioMode={scenarioMode}
                setScenarioMode={setScenarioMode}
                selectedScenarioId={selectedScenarioId}
                onScenarioChange={handleScenarioSelectionChange}
                customProblemText={customProblemText}
                setCustomProblemText={setCustomProblemText}
                scenarioWarning={scenarioWarning}
                scenarioText={scenarioText}
                scenarioLang={scenarioLang}
                translatedScenario={translatedScenario}
                scenarioLoading={scenarioLoading}
                translateLoading={translateScenarioLoading}
                selectedLanguage={selectedLanguage}
                languages={languages}
                userApiKey={userApiKey}
                t={t.scenario}
                tTts={t.tts}
                tErrors={t.errors}
                uiExtra={extras.ui}
                pdfDownloadingKey={pdfDownloadingKey}
                apiError={scenarioError}
                onDismissError={() => setScenarioError(null)}
                onReportError={(err) => setScenarioError(err)}
                onOpenSettings={handleOpenSettings}
                onRunScenario={handleRunScenario}
                onTranslate={handleTranslateScenario}
                onDownloadPdf={downloadPdf}
              />
            )}

            {activeTab === "notice" && (
              <NoticeTab
                noticeMatter={noticeMatter}
                setNoticeMatter={setNoticeMatter}
                senderInfo={senderInfo}
                setSenderInfo={setSenderInfo}
                recipientInfo={recipientInfo}
                setRecipientInfo={setRecipientInfo}
                claimAmt={claimAmt}
                setClaimAmt={setClaimAmt}
                factsInput={factsInput}
                setFactsInput={setFactsInput}
                demandsInput={demandsInput}
                setDemandsInput={setDemandsInput}
                onFieldEdit={() => setNoticeDirty(true)}
                legalNoticeDraft={legalNoticeDraft}
                noticeLang={noticeLang}
                translatedNotice={translatedNotice}
                noticeLoading={noticeLoading}
                translateLoading={translateNoticeLoading}
                selectedLanguage={selectedLanguage}
                languages={languages}
                userApiKey={userApiKey}
                t={t.notice}
                tTts={t.tts}
                tErrors={t.errors}
                uiExtra={extras.ui}
                pdfDownloadingKey={pdfDownloadingKey}
                apiError={noticeError}
                onDismissError={() => setNoticeError(null)}
                onReportError={(err) => setNoticeError(err)}
                onOpenSettings={handleOpenSettings}
                onGenerateNotice={handleGenerateNotice}
                onTranslate={handleTranslateNotice}
                onDownloadPdf={downloadPdf}
              />
            )}
          </div>
        </ErrorBoundary>

        <footer className="mt-12 border-t border-[#E5E3DC] pt-6 text-center text-xs text-[#525A65]">
          <div className="font-medium text-[#374151]">{t.footer.tagline}</div>
          <p className="mx-auto mt-1.5 max-w-3xl leading-relaxed text-[#525A65]">
            {t.footer.disclaimer}
          </p>
        </footer>
      </main>
    </>
  );
}
