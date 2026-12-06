"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import Navbar from "./Navbar";
import OnboardingGuide from "./OnboardingGuide";
import DocumentWorkspace from "./DocumentWorkspace";
import SimplifierTab from "./SimplifierTab";
import QnaTab from "./QnaTab";
import ScenarioTab from "./ScenarioTab";
import NoticeTab from "./NoticeTab";
import type { CitizenScenario } from "@/lib/legal_knowledge";
import type { ChatMessage, GeminiModelInfo } from "@/lib/gemini_engine";
import {
  UI_TRANSLATIONS,
  isValidAppLanguage,
  type AppLanguage,
} from "@/lib/i18n";

export interface InitialAppProps {
  scenarios: CitizenScenario[];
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
  return {
    matter: "Refund of Withheld Security Deposit & Breach of Lease",
    amount: "₹64,000",
    facts:
      "Tenant vacated Flat 304, Palm Grove Residences peacefully on 30th Sept after giving due notice. Premises was handed over in good condition. Landlord unlawfully withheld the security deposit citing normal wear-and-tear.",
    demands:
      "1. Immediate refund of ₹64,000 security deposit.\n2. Interest at 18% p.a. from date of vacating.\n3. ₹10,000 towards mental harassment and legal costs.",
  };
}

function makeInitialGreeting(lang: AppLanguage, docTitle: string): ChatMessage {
  const strings = UI_TRANSLATIONS[lang];
  const content = docTitle
    ? strings.qna.initialGreetingWithDoc(docTitle, strings.footer.disclaimer)
    : strings.qna.initialGreetingNoDoc(strings.footer.disclaimer);
  return { role: "assistant", content };
}

export default function LegalAssistantApp({
  scenarios,
  models,
  languages,
  hasServerKey,
}: InitialAppProps) {
  // No pre-uploaded leases: starts clean until user uploads a PDF/TXT
  const [activeDocTitle, setActiveDocTitle] = useState("");
  const [activeDocText, setActiveDocText] = useState("");
  const [activeDocUnrelated, setActiveDocUnrelated] = useState(false);

  const [selectedLanguage, setSelectedLanguage] = useState<AppLanguage>("en");
  const t = UI_TRANSLATIONS[selectedLanguage];

  const [selectedModel, setSelectedModel] = useState(
    models[0]?.id ?? "gemini-3.8-flash"
  );
  const [userApiKey, setUserApiKey] = useState("");
  const [serverKeySaved, setServerKeySaved] = useState(hasServerKey);
  const [settingsOpen, setSettingsOpen] = useState(false);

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
      }
    } catch {
      // ignore storage errors
    }
  }, [models]);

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
    makeInitialGreeting("en", ""),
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
    // Keep initial welcome greeting localized if user hasn't started chatting yet
    setChatHistory((prev) =>
      prev.length <= 1 && prev[0]?.role === "assistant"
        ? [makeInitialGreeting(lang, activeDocTitle)]
        : prev
    );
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
        ? [makeInitialGreeting(selectedLanguage, title)]
        : prev
    );
  };

  const handleResetSession = () => {
    setChatHistory([makeInitialGreeting(selectedLanguage, activeDocTitle)]);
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

  const postJsonWithTimeout = async (
    url: string,
    payload: unknown,
    timeoutMs: number = 180000
  ) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await res.json();
      return { res, data };
    } finally {
      clearTimeout(timer);
    }
  };

  // Tab 1 Handlers
  const handleSimplify = async () => {
    if (!activeDocText.trim()) return;
    setSimplifyLoading(true);
    setSimplifyError(null);
    try {
      const { res, data } = await postJsonWithTimeout("/api/simplify", {
        documentText: activeDocText,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setSimplifyError({
          message: data.error || "Failed to simplify document.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setSimplificationText(data.text);
      setTranslatedSimplification(null);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setSimplifyError({
        message: isAbort
          ? "Request timed out after 3 minutes due to high Gemini server load. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error",
      });
    } finally {
      setSimplifyLoading(false);
    }
  };

  const handleTranslateSummary = async (targetLang: AppLanguage) => {
    if (!simplificationText) return;
    setTranslateSummaryLoading(true);
    setSimplifyError(null);
    try {
      const { res, data } = await postJsonWithTimeout("/api/translate", {
        text: simplificationText,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setSimplifyError({
          message: data.error || "Translation failed.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setTranslatedSimplification({
        lang: targetLang,
        text: data.translated_text,
      });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setSimplifyError({
        message: isAbort
          ? "Translation timed out after 3 minutes due to high Gemini server load. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error during translation",
      });
    } finally {
      setTranslateSummaryLoading(false);
    }
  };

  // Tab 2 Handlers
  const sendLegalQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || chatLoading) return;
    setQnaError(null);
    const previousHistory = chatHistory;
    const updatedHistory: ChatMessage[] = [
      ...chatHistory,
      { role: "user", content: trimmed },
    ];
    setChatHistory(updatedHistory);
    setChatInput("");
    setChatLoading(true);
    try {
      const { res, data } = await postJsonWithTimeout("/api/qna", {
        userQuery: trimmed,
        documentContext: activeDocText,
        chatHistory: updatedHistory,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setChatHistory(previousHistory);
        setChatInput(trimmed);
        setQnaError({
          message: data.error || "Failed to get answer from Gemini API.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setChatHistory((prev) => [
        ...prev,
        { role: "assistant", content: data.answer },
      ]);
    } catch (err) {
      setChatHistory(previousHistory);
      setChatInput(trimmed);
      const isAbort = err instanceof Error && err.name === "AbortError";
      setQnaError({
        message: isAbort
          ? "Request timed out. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error",
      });
    } finally {
      setChatLoading(false);
    }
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
    setTranslateChatLoading(true);
    setQnaError(null);
    try {
      const { res, data } = await postJsonWithTimeout("/api/translate", {
        text: chatHistory[targetIdx].content,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setQnaError({
          message: data.error || "Translation failed.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setChatHistory((prev) =>
        prev.map((m, idx) =>
          idx === targetIdx ? { ...m, translated: data.translated_text } : m
        )
      );
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setQnaError({
        message: isAbort
          ? "Translation timed out after 90s. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error during translation",
      });
    } finally {
      setTranslateChatLoading(false);
    }
  };

  // Tab 3 Handlers
  const handleRunScenario = async (description: string) => {
    if (!description.trim()) {
      setScenarioWarning(t.scenario.emptyWarning);
      return;
    }
    setScenarioWarning(null);
    setScenarioError(null);
    setScenarioLoading(true);
    try {
      const { res, data } = await postJsonWithTimeout("/api/scenario", {
        problemDescription: description,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setScenarioError({
          message: data.error || "Failed to generate procedure roadmap.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setScenarioText(data.text);
      setTranslatedScenario(null);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setScenarioError({
        message: isAbort
          ? "Request timed out after 90s. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error",
      });
    } finally {
      setScenarioLoading(false);
    }
  };

  const handleTranslateScenario = async (targetLang: AppLanguage) => {
    if (!scenarioText) return;
    setTranslateScenarioLoading(true);
    setScenarioError(null);
    try {
      const { res, data } = await postJsonWithTimeout("/api/translate", {
        text: scenarioText,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setScenarioError({
          message: data.error || "Translation failed.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setTranslatedScenario({ lang: targetLang, text: data.translated_text });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setScenarioError({
        message: isAbort
          ? "Translation timed out after 90s. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error during translation",
      });
    } finally {
      setTranslateScenarioLoading(false);
    }
  };

  // Tab 4 Handlers
  const handleGenerateNotice = async () => {
    setNoticeLoading(true);
    setNoticeError(null);
    try {
      const { res, data } = await postJsonWithTimeout("/api/notice", {
        scenarioTitle: noticeMatter,
        senderName: senderInfo,
        recipientName: recipientInfo,
        claimAmount: claimAmt,
        factsSummary: factsInput,
        demands: demandsInput,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setNoticeError({
          message: data.error || "Failed to generate legal notice.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setLegalNoticeDraft(data.notice_text);
      setTranslatedNotice(null);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setNoticeError({
        message: isAbort
          ? "Request timed out after 90s. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error",
      });
    } finally {
      setNoticeLoading(false);
    }
  };

  const handleTranslateNotice = async (targetLang: AppLanguage) => {
    if (!legalNoticeDraft) return;
    setTranslateNoticeLoading(true);
    setNoticeError(null);
    try {
      const { res, data } = await postJsonWithTimeout("/api/translate", {
        text: legalNoticeDraft,
        targetLanguage: targetLang,
        apiKey: userApiKey || null,
        modelName: selectedModel,
      });
      if (!res.ok || !data.success) {
        setNoticeError({
          message: data.error || "Translation failed.",
          requiresApiKey: data.requiresApiKey,
        });
        return;
      }
      setTranslatedNotice({ lang: targetLang, text: data.translated_text });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setNoticeError({
        message: isAbort
          ? "Translation timed out after 90s. Please try again."
          : err instanceof Error
            ? err.message
            : "Network error during translation",
      });
    } finally {
      setTranslateNoticeLoading(false);
    }
  };

  const workflowTabs = [
    {
      id: "simplifier" as const,
      step: t.hero.tabs.simplifier.step,
      title: t.hero.tabs.simplifier.title,
    },
    {
      id: "qna" as const,
      step: t.hero.tabs.qna.step,
      title: t.hero.tabs.qna.title,
    },
    {
      id: "scenario" as const,
      step: t.hero.tabs.scenario.step,
      title: t.hero.tabs.scenario.title,
    },
    {
      id: "notice" as const,
      step: t.hero.tabs.notice.step,
      title: t.hero.tabs.notice.title,
    },
  ];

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
        dir={selectedLanguage === "ur" ? "rtl" : "ltr"}
        className="mx-auto max-w-[1160px] px-5 pt-10 pb-16"
      >
        {/* ===================================================================
            EDITORIAL HERO SECTION
           =================================================================== */}
        <section className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-md border border-[#E0DDD5] bg-white px-3 py-1 font-mono-label text-[0.7rem] font-medium tracking-[0.08em] text-[#4B5563] uppercase shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <ShieldCheck size={13} className="text-[#182D4F]" />
              {t.hero.eyebrow}
            </span>

            {isApiReady ? (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono-label text-[0.7rem] font-medium text-emerald-800">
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

          <p className="mt-4 max-w-2xl text-[0.98rem] leading-[1.65] text-[#4B5563]">
            {t.hero.subtitle}
          </p>

          {/* 4-Column Numbered Editorial Workflow Strip */}
          <div
            role="tablist"
            className="mt-8 grid grid-cols-2 gap-4 border-t border-b border-[#E5E3DC] pt-5 sm:grid-cols-4"
          >
            {workflowTabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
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
                        : "text-[#6B7280] group-hover:text-[#374151]"
                    }`}
                  >
                    {tab.step}
                  </div>
                  <div
                    className={`mt-1 text-[0.95rem] font-semibold ${
                      isSelected
                        ? "text-[#141923]"
                        : "text-[#4B5563] group-hover:text-[#141923]"
                    }`}
                  >
                    {tab.title}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <OnboardingGuide t={t.guide} />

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
            t={t.qna}
            tErrors={t.errors}
            pdfDownloadingKey={pdfDownloadingKey}
            apiError={qnaError}
            onDismissError={() => setQnaError(null)}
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
            t={t.scenario}
            tErrors={t.errors}
            pdfDownloadingKey={pdfDownloadingKey}
            apiError={scenarioError}
            onDismissError={() => setScenarioError(null)}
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
            t={t.notice}
            tErrors={t.errors}
            pdfDownloadingKey={pdfDownloadingKey}
            apiError={noticeError}
            onDismissError={() => setNoticeError(null)}
            onOpenSettings={() => setSettingsOpen(true)}
            onGenerateNotice={handleGenerateNotice}
            onTranslate={handleTranslateNotice}
            onDownloadPdf={downloadPdf}
          />
        )}

        <footer className="mt-12 border-t border-[#E5E3DC] pt-6 text-center text-xs text-[#6B7280]">
          <div className="font-medium text-[#374151]">{t.footer.tagline}</div>
          <p className="mx-auto mt-1.5 max-w-3xl leading-relaxed text-[#6B7280]">
            {t.footer.disclaimer}
          </p>
        </footer>
      </main>
    </>
  );
}
