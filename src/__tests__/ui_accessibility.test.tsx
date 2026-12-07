import React from "react";
import { describe, expect, it, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LegalAssistantApp from "@/components/LegalAssistantApp";
import {
  CITIZEN_SCENARIOS,
  LEGAL_DISCLAIMER_TEXT,
  LEGAL_JARGON_DICT,
  SUPPORTED_LANGUAGES,
} from "@/lib/legal_knowledge";
import { GEMINI_MODELS } from "@/lib/gemini_engine";

describe("LegalAssistantApp UI & Accessibility", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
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

    // ArrowRight moves focus & active tab to Statutory Q&A
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", tabs[1].id);

    // End moves to Legal Notice Draft; Home moves back to Document Simplifier
    fireEvent.keyDown(tabs[1], { key: "End" });
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[3], { key: "Home" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("links form labels properly in API Settings, ScenarioTab, and NoticeTab", async () => {
    const user = userEvent.setup();
    renderApp();

    // API Settings dialog opens and closes on Escape
    const settingsBtn = screen.getByRole("button", { name: /configure api key/i });
    await user.click(settingsBtn);
    expect(settingsBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/gemini api key/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/reasoning model/i)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Switch to Dispute Roadmap tab and verify associated labels
    await user.click(screen.getByRole("tab", { name: /dispute roadmap/i }));
    expect(screen.getByLabelText(/select scenario/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /describe custom problem/i }));
    expect(screen.getByLabelText(/describe your legal issue/i)).toBeInTheDocument();

    // Switch to Legal Notice tab and verify all 6 labeled inputs
    await user.click(screen.getByRole("tab", { name: /legal notice draft/i }));
    expect(screen.getByLabelText(/matter \/ dispute title/i)).toBeInTheDocument();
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
});
