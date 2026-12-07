"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import Navbar from "./Navbar";
import OnboardingGuide from "./OnboardingGuide";
import DocumentWorkspace from "./DocumentWorkspace";
import SimplifierTab from "./SimplifierTab";
import QnaTab from "./QnaTab";
import ScenarioTab from "./ScenarioTab";
import NoticeTab from "./NoticeTab";
import {
  LEGAL_JARGON_DICT,
  type CitizenScenario,
  type JargonEntry,
} from "@/lib/legal_knowledge";
import {
  DEFAULT_MODEL,
  type ChatMessage,
  type GeminiModelInfo,
} from "@/lib/gemini_engine";
import {
  UI_TRANSLATIONS_BASE,
  getSyncUiTranslations,
  loadUiTranslations,
  isValidAppLanguage,
  type AppLanguage,
  type UIStrings,
} from "@/lib/i18n";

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

function getNoticeDefaults(scenarioId: string) {
  if (scenarioId === "consumer_defective_goods") {
    return {
      matter: "Deficiency in Service & Defective Product Replacement / Refund",
      amount: "₹45,000",
      facts:
        "Purchased electronic item via Order ID #88492. Item was defective on delivery and service center failed to repair. Seller and e-commerce platform rejected return request.",
      demands:
        "1. Full refund of ₹45,000 invoice value.\n2. Replacement of defective unit.\n3. Compensation of ₹15,000 for unfair trade practice.",
    };
  }
  if (scenarioId === "cheque_bounce") {
    return {
      matter:
        "Statutory Demand Notice under Section 138 of Negotiable Instruments Act",
      amount: "₹1,50,000",
      facts:
        "Cheque No. 492019 dated 10th Oct drawn on HDFC Bank was returned dishonoured with bank memo 'Funds Insufficient' on 15th Oct.",
      demands:
        "1. Immediate payment of cheque amount ₹1,50,000 within 15 days.\n2. Notice that failure to pay will result in criminal prosecution under Section 138 NI Act.",
    };
  }
  if (scenarioId === "builder_rera_delay") {
    return {
      matter: "Delay in Possession & Interest Claim under Section 18 RERA 2016",
      amount: "₹40,00,000",
      facts:
        "Booked flat under Agreement for Sale with promised handover date 31st Dec 2024. Possession has been delayed by over 18 months without RERA delay interest.",
      demands:
        "1. Immediate handover of flat with Occupation Certificate or full refund with statutory RERA interest.\n2. Compensation for mental agony and rental expenses.",
    };
  }
  if (scenarioId === "cyber_financial_fraud") {
    return {
      matter: "Unauthorized Electronic Debit & RBI Zero-Liability Dispute",
      amount: "₹50,000",
      facts:
        "Unauthorized UPI/net-banking debit occurred due to third-party phishing. Reported immediately to National Cyber Helpline 1930 and Home Bank Branch within 3 working days.",
      demands:
        "1. Reversal/shadow credit of ₹50,000 under RBI Zero Liability Circular.\n2. Preservation of recipient bank trail and CCTV/IP logs.",
    };
  }
  return {
    matter: "Refund of Withheld Security Deposit & Breach of Lease",
    amount: "₹64,000",
    facts:
      "Tenant vacated Flat 304, Palm Grove Residences peacefully on 30th Sept after giving due notice. Premises was handed over in good condition. Landlord unlawfully withheld the security deposit citing normal wear-and-tear.",
    demands:
      "1. Immediate refund of ₹64,000 security deposit.\n2. Interest at 18% p.a. from date of vacating.\n3. ₹10,000 towards mental harassment and legal costs.",
  };
}

function makeInitialGreeting(
  strings: UIStrings,
  docTitle: string
): ChatMessage {
  const content = docTitle
    ? strings.qna.initialGreetingWithDoc(docTitle, strings.footer.disclaimer)
    : strings.qna.initialGreetingNoDoc(strings.footer.disclaimer);
  return { role: "assistant", content };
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

  const [selectedModel, setSelectedModel] = useState(
    models[0]?.id ?? DEFAULT_MODEL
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

  const applyLanguageStrings = useCallback(
    async (lang: AppLanguage, docTitle: string) => {
      const loaded = await loadUiTranslations(lang);
      setT(loaded);
      setChatHistory((prev) =>
        prev.length <= 1 && prev[0]?.role === "assistant"
          ? [makeInitialGreeting(loaded, docTitle)]
          : prev
      );
    },
    []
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
        void applyLanguageStrings(savedLang, "");
      }
    } catch {
      // ignore storage errors
    }
  }, [models, applyLanguageStrings]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = selectedLanguage;
    }
  }, [selectedLanguage]);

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

  const [activeTab, setActiveTab] = useState<MainTab>("simplifier");

  // Tab 1: Simplifier
  const [simplificationText, setSimplificationText] = useState<string | null>(
    null
  );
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
    makeInitialGreeting(UI_TRANSLATIONS_BASE.en, ""),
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
  const initialDefaults = getNoticeDefaults(
    scenarios[0]?.id ?? "deposit_refund"
  );
  const [noticeMatter, setNoticeMatter] = useState(initialDefaults.matter);
  const [senderInfo, setSenderInfo] = useState(
    "Ms. Ananya Sharma, Flat 101, Sunshine Heights, Bengaluru"
  );
  const [recipientInfo, setRecipientInfo] = useState(
    "Mr. Rajesh Kumar, B-402, Green Acres, Sector 62, Noida, UP"
  );
  const [claimAmt, setClaimAmt] = useState(initialDefaults.amount);
  const [factsInput, setFactsInput] = useState(initialDefaults.facts);
  const [demandsInput, setDemandsInput] = useState(initialDefaults.demands);
  const [legalNoticeDraft, setLegalNoticeDraft] = useState<string | null>(null);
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
    if (lang in UI_TRANSLATIONS_BASE) {
      setT(syncStrings);
      setChatHistory((prev) =>
        prev.length <= 1 && prev[0]?.role === "assistant"
          ? [makeInitialGreeting(syncStrings, activeDocTitle)]
          : prev
      );
    } else {
      void applyLanguageStrings(lang, activeDocTitle);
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
        ? [makeInitialGreeting(t, title)]
        : prev
    );
  };

  const handleResetSession = () => {
    setChatHistory([makeInitialGreeting(t, activeDocTitle)]);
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
    const defs = getNoticeDefaults(newId);
    setNoticeMatter(defs.matter);
    setClaimAmt(defs.amount);
    setFactsInput(defs.facts);
    setDemandsInput(defs.demands);
  };

  const downloadPdf = async (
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
  };

  /**
   * Shared API POST runner with timeout, consistent error reporting, and loading flags.
   */
  const executeApiPost = async <T extends { success?: boolean; error?: string; requiresApiKey?: boolean }>(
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
          ? opts.timeoutMessage ||
            "Request timed out after 3 minutes due to high Gemini server load. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error",
      });
    } finally {
      clearTimeout(timer);
      opts.setLoading(false);
    }
  };

  // Tab 1 Handlers
  const handleSimplify = async () => {
    if (!activeDocText.trim()) return;
    await executeApiPost<{ success?: boolean; text: string; error?: string; requiresApiKey?: boolean }>(
      "/api/simplify",
      {
        documentText: activeDocText,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setSimplifyLoading,
        setError: setSimplifyError,
        fallbackError: "Failed to simplify document.",
        onSuccess: (data) => {
          setSimplificationText(data.text);
          setTranslatedSimplification(null);
        },
      }
    );
  };

  const handleTranslateSummary = async (targetLang: AppLanguage) => {
    if (!simplificationText) return;
    await executeApiPost<{ success?: boolean; translated_text: string; error?: string; requiresApiKey?: boolean }>(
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
        fallbackError: "Translation failed.",
        onSuccess: (data) => {
          setTranslatedSimplification({
            lang: targetLang,
            text: data.translated_text,
          });
        },
      }
    );
  };

  // Tab 2 Handlers
  const sendLegalQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || chatLoading) return;
    const previousHistory = chatHistory;
    const updatedHistory: ChatMessage[] = [
      ...chatHistory,
      { role: "user", content: trimmed },
    ];
    setChatHistory(updatedHistory);
    setChatInput("");

    await executeApiPost<{ success?: boolean; answer: string; error?: string; requiresApiKey?: boolean }>(
      "/api/qna",
      {
        userQuery: trimmed,
        documentContext: activeDocText,
        chatHistory: updatedHistory,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setChatLoading,
        setError: setQnaError,
        fallbackError: "Failed to get answer from Gemini API.",
        onFailure: () => {
          setChatHistory(previousHistory);
          setChatInput(trimmed);
        },
        onSuccess: (data) => {
          setChatHistory((prev) => [
            ...prev,
            { role: "assistant", content: data.answer },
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

    await executeApiPost<{ success?: boolean; translated_text: string; error?: string; requiresApiKey?: boolean }>(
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
        fallbackError: "Translation failed.",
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

  // Tab 3 Handlers
  const handleRunScenario = async (description: string) => {
    if (!description.trim()) {
      setScenarioWarning(t.scenario.emptyWarning);
      return;
    }
    setScenarioWarning(null);
    await executeApiPost<{ success?: boolean; text: string; error?: string; requiresApiKey?: boolean }>(
      "/api/scenario",
      {
        problemDescription: description,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setScenarioLoading,
        setError: setScenarioError,
        fallbackError: "Failed to generate procedure roadmap.",
        onSuccess: (data) => {
          setScenarioText(data.text);
          setTranslatedScenario(null);
        },
      }
    );
  };

  const handleTranslateScenario = async (targetLang: AppLanguage) => {
    if (!scenarioText) return;
    await executeApiPost<{ success?: boolean; translated_text: string; error?: string; requiresApiKey?: boolean }>(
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
        fallbackError: "Translation failed.",
        onSuccess: (data) => {
          setTranslatedScenario({
            lang: targetLang,
            text: data.translated_text,
          });
        },
      }
    );
  };

  // Tab 4 Handlers
  const handleGenerateNotice = async () => {
    await executeApiPost<{ success?: boolean; notice_text: string; error?: string; requiresApiKey?: boolean }>(
      "/api/notice",
      {
        scenarioTitle: noticeMatter,
        senderName: senderInfo,
        recipientName: recipientInfo,
        claimAmount: claimAmt,
        factsSummary: factsInput,
        demands: demandsInput,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      },
      {
        setLoading: setNoticeLoading,
        setError: setNoticeError,
        fallbackError: "Failed to generate legal notice.",
        onSuccess: (data) => {
          setLegalNoticeDraft(data.notice_text);
          setTranslatedNotice(null);
        },
      }
    );
  };

  const handleTranslateNotice = async (targetLang: AppLanguage) => {
    if (!legalNoticeDraft) return;
    await executeApiPost<{ success?: boolean; translated_text: string; error?: string; requiresApiKey?: boolean }>(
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
        fallbackError: "Translation failed.",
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
                onClick={() => setSettingsOpen(true)}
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
            aria-label="Legal assistance tools"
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

        <OnboardingGuide t={t.guide} jargon={jargon} />

        {(activeTab === "simplifier" || activeTab === "qna") && (
          <DocumentWorkspace
            activeDocTitle={activeDocTitle}
            activeDocUnrelated={activeDocUnrelated}
            wordCount={wordCount}
            userApiKey={userApiKey}
            selectedModel={selectedModel}
            t={t.workspace}
            tErrors={t.errors}
            onOpenSettings={() => setSettingsOpen(true)}
            onDocumentActivated={handleDocumentActivated}
          />
        )}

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
              simplificationText={simplificationText}
              translatedSimplification={translatedSimplification}
              simplifyLoading={simplifyLoading}
              translateLoading={translateSummaryLoading}
              pdfDownloadingKey={pdfDownloadingKey}
              apiError={simplifyError}
              onDismissError={() => setSimplifyError(null)}
              onReportError={(err) => setSimplifyError(err)}
              onOpenSettings={() => setSettingsOpen(true)}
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
              pdfDownloadingKey={pdfDownloadingKey}
              apiError={qnaError}
              onDismissError={() => setQnaError(null)}
              onReportError={(err) => setQnaError(err)}
              onOpenSettings={() => setSettingsOpen(true)}
              onSendQuery={sendLegalQuery}
              onTranslateLatest={handleTranslateLatestChat}
              onDownloadPdf={downloadPdf}
            />
          )}

          {activeTab === "scenario" && (
            <ScenarioTab
              scenarios={scenarios}
              scenarioMode={scenarioMode}
              setScenarioMode={setScenarioMode}
              selectedScenarioId={selectedScenarioId}
              onScenarioChange={handleScenarioSelectionChange}
              customProblemText={customProblemText}
              setCustomProblemText={setCustomProblemText}
              scenarioWarning={scenarioWarning}
              scenarioText={scenarioText}
              translatedScenario={translatedScenario}
              scenarioLoading={scenarioLoading}
              translateLoading={translateScenarioLoading}
              selectedLanguage={selectedLanguage}
              languages={languages}
              userApiKey={userApiKey}
              t={t.scenario}
              tTts={t.tts}
              tErrors={t.errors}
              pdfDownloadingKey={pdfDownloadingKey}
              apiError={scenarioError}
              onDismissError={() => setScenarioError(null)}
              onReportError={(err) => setScenarioError(err)}
              onOpenSettings={() => setSettingsOpen(true)}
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
              legalNoticeDraft={legalNoticeDraft}
              translatedNotice={translatedNotice}
              noticeLoading={noticeLoading}
              translateLoading={translateNoticeLoading}
              selectedLanguage={selectedLanguage}
              languages={languages}
              userApiKey={userApiKey}
              t={t.notice}
              tTts={t.tts}
              tErrors={t.errors}
              pdfDownloadingKey={pdfDownloadingKey}
              apiError={noticeError}
              onDismissError={() => setNoticeError(null)}
              onReportError={(err) => setNoticeError(err)}
              onOpenSettings={() => setSettingsOpen(true)}
              onGenerateNotice={handleGenerateNotice}
              onTranslate={handleTranslateNotice}
              onDownloadPdf={downloadPdf}
            />
          )}
        </div>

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
