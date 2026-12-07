import React from "react";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LegalAssistantApp from "@/components/LegalAssistantApp";
import DocumentWorkspace from "@/components/DocumentWorkspace";
import ReadAloudButton from "@/components/ReadAloudButton";
import {
  extractDisputeHeading,
  buildSafePdfSlug,
} from "@/components/SimplifierTab";
import {
  CITIZEN_SCENARIOS,
  LEGAL_DISCLAIMER_TEXT,
  LEGAL_JARGON_DICT,
  SUPPORTED_LANGUAGES,
} from "@/lib/legal_knowledge";
import { GEMINI_MODELS } from "@/lib/gemini_engine";
import { UI_TRANSLATIONS_BASE } from "@/lib/i18n";

describe("LegalAssistantApp UI & Accessibility", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
    vi.restoreAllMocks();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  });

  function renderApp() {
    return render(
      <LegalAssistantApp
        scenarios={CITIZEN_SCENARIOS}
        jargon={LEGAL_JARGON_DICT}
        models={GEMINI_MODELS}
        languages={SUPPORTED_LANGUAGES}
        disclaimer={LEGAL_DISCLAIMER_TEXT}
        hasServerKey={false}
      />
    );
  }

  it("provides WAI-ARIA tablist keyboard navigation and tabpanels", async () => {
    renderApp();

    const tablist = screen.getByRole("tablist", { name: /legal assistance tools/i });
    expect(tablist).toBeInTheDocument();

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", tabs[0].id);

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", tabs[1].id);

    fireEvent.keyDown(tabs[1], { key: "End" });
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[3], { key: "Home" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("links form labels properly in API Settings, ScenarioTab, and NoticeTab", async () => {
    const user = userEvent.setup();
    renderApp();

    const settingsBtn = screen.getByRole("button", { name: /configure api key/i });
    await user.click(settingsBtn);
    expect(settingsBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/gemini api key/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/reasoning model/i)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /dispute roadmap/i }));
    expect(await screen.findByLabelText(/select scenario/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /describe custom problem/i }));
    expect(screen.getByLabelText(/describe your legal issue/i)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /legal notice draft/i }));
    expect(await screen.findByLabelText(/matter \/ dispute title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/sender \/ complainant/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/disputed claim/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/recipient \/ opposite party/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/key facts/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/specific demands/i)).toBeInTheDocument();
  });

  it("exposes and filters the Plain-English Legal Glossary from LEGAL_JARGON_DICT", async () => {
    const user = userEvent.setup();
    renderApp();

    const glossaryBtn = screen.getByRole("button", {
      name: /plain-english legal glossary/i,
    });
    await user.click(glossaryBtn);
    expect(glossaryBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Indemnity / Indemnify")).toBeInTheDocument();
    expect(screen.getByText("Force Majeure")).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/filter legal glossary terms/i);
    await user.type(searchInput, "Injunction");
    expect(
      screen.getByRole("heading", { name: /Injunction/i })
    ).toBeInTheDocument();
    expect(screen.queryByText("Force Majeure")).not.toBeInTheDocument();
  });

  it("updates html lang and RTL direction when switching to Urdu", async () => {
    const user = userEvent.setup();
    renderApp();

    const langSelect = screen.getByLabelText("App language");
    await user.selectOptions(langSelect, "ur");

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("ur");
      expect(screen.getByRole("main")).toHaveAttribute("dir", "rtl");
    });
  });

  it("handles unrelated document warning and Load Anyway in DocumentWorkspace", async () => {
    const user = userEvent.setup();
    const onActivated = vi.fn();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          fileName: "recipe.txt",
          fileCount: 1,
          text: "Mix flour and bake for thirty minutes.",
          pages: 1,
          wordCount: 7,
          type: "txt",
          validation: {
            status: "unrelated",
            isValidLegal: false,
            wordCount: 7,
            matchedTerms: [],
            title: "Uploaded Document Is Not Related to Legal Notices or Disputes",
            message: "Does not appear to be legal.",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(
      <DocumentWorkspace
        activeDocTitle=""
        activeDocUnrelated={false}
        wordCount={0}
        userApiKey=""
        selectedModel="gemini-3.5-flash-lite"
        t={UI_TRANSLATIONS_BASE.en.workspace}
        tErrors={UI_TRANSLATIONS_BASE.en.errors}
        onOpenSettings={vi.fn()}
        onDocumentActivated={onActivated}
      />
    );

    const fileInput = screen.getByLabelText(UI_TRANSLATIONS_BASE.en.workspace.chooseFileBtn);
    await user.upload(fileInput, new File(["recipe"], "recipe.txt", { type: "text/plain" }));

    expect(
      await screen.findByText(/Uploaded Document Is Not Related/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /load anyway/i }));
    expect(onActivated).toHaveBeenCalledWith(
      "recipe.txt",
      "Mix flour and bake for thirty minutes.",
      true
    );
  });

  it("extracts dispute headings and safe PDF slugs cleanly", () => {
    const md = [
      "| Detail | What Your Document Says |",
      "| :--- | :--- |",
      "| **Dispute Reason / Main Subject** | Refund of ₹64,000 Security Deposit |",
    ].join("\n");
    const heading = extractDisputeHeading(md);
    expect(heading).toBe("Refund of ₹64,000 Security Deposit");
    expect(buildSafePdfSlug(heading, "hi")).toBe(
      "refund_of_64_000_security_deposit_hi.pdf"
    );
  });

  it("falls back to browser SpeechSynthesis when /api/tts fails in ReadAloudButton", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "No key", requiresApiKey: true }), {
        status: 401,
      })
    );

    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ lang: "en-IN", name: "English India" }],
        speak: speakMock,
        cancel: cancelMock,
        pause: vi.fn(),
        resume: vi.fn(),
      },
    });
    // Minimal SpeechSynthesisUtterance constructor for jsdom
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
      class MockUtterance {
        text: string;
        lang = "";
        rate = 1;
        pitch = 1;
        constructor(text: string) {
          this.text = text;
        }
      };

    render(
      <ReadAloudButton
        text="Your security deposit must be refunded within 15 days."
        language="en"
        userApiKey=""
        t={UI_TRANSLATIONS_BASE.en.tts}
      />
    );

    await user.click(screen.getByRole("button", { name: /read aloud/i }));
    await waitFor(() => expect(speakMock).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: /stop/i })).toBeInTheDocument();
  });
});
