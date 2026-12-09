import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LegalAssistantApp from "@/components/LegalAssistantApp";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import CameraCaptureModal from "@/components/CameraCaptureModal";
import {
  CITIZEN_SCENARIOS,
  LEGAL_DISCLAIMER_TEXT,
  LEGAL_JARGON_DICT,
  SUPPORTED_LANGUAGES,
} from "@/lib/legal_knowledge";
import { GEMINI_MODELS } from "@/lib/gemini_engine";
import { UI_TRANSLATIONS_BASE } from "@/lib/i18n";

describe("UI workflows across Simplifier, Q&A, Scenario, Notice, Camera, and Markdown", () => {
  beforeEach(() => {
    localStorage.clear();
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
        hasServerKey={true}
      />
    );
  }

  it("completes upload -> simplify -> translate -> Q&A -> scenario -> notice flows", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/upload") {
        return new Response(
          JSON.stringify({
            fileName: "lease_notice.txt",
            fileCount: 1,
            text: "Legal notice under Model Tenancy Act for ₹64,000 security deposit refund.",
            pages: 1,
            wordCount: 12,
            type: "txt",
            validation: { status: "valid", isValidLegal: true, wordCount: 12, matchedTerms: ["legal", "notice"] },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url === "/api/simplify") {
        return new Response(
          JSON.stringify({
            success: true,
            text: "### 📌 1. Quick Snapshot\n| Detail | What Your Document Says |\n| :--- | :--- |\n| **Dispute Reason** | Deposit Refund |",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url === "/api/translate") {
        return new Response(
          JSON.stringify({ success: true, translated_text: "### सारांश\nजमा वापसी" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url === "/api/qna") {
        return new Response(
          JSON.stringify({ success: true, answer: "Section 73 of Indian Contract Act applies." }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url === "/api/scenario") {
        return new Response(
          JSON.stringify({ success: true, text: "1. Gather agreement\n2. Send notice" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url === "/api/notice") {
        return new Response(
          JSON.stringify({ success: true, notice_text: "RPAD LEGAL NOTICE\nDemand ₹64,000" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("{}", { status: 404 });
    });

    renderApp();

    // 1. Upload valid legal file
    const fileInput = screen.getByLabelText(UI_TRANSLATIONS_BASE.en.workspace.chooseFileBtn);
    await user.upload(
      fileInput,
      new File(["Legal notice lease deposit refund"], "lease_notice.txt", { type: "text/plain" })
    );
    expect(
      await screen.findByText(/Legal relevance verified/i)
    ).toBeInTheDocument();

    // 2. Simplify & Translate
    await user.click(screen.getByRole("button", { name: /simplify active document/i }));
    expect(await screen.findByText(/1\. Quick Snapshot/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /translate summary/i }));
    expect(await screen.findByText(/जमा वापसी/i)).toBeInTheDocument();

    // 3. Q&A tab: ask a query & translate response
    await user.click(screen.getByRole("tab", { name: /statutory q&a/i }));
    const qnaInput = await screen.findByPlaceholderText(/ask a legal question/i);
    await user.type(qnaInput, "Which section applies?");
    await user.click(screen.getByRole("button", { name: /^ask$/i }));
    expect(await screen.findByText(/Section 73 of Indian Contract Act/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /translate response/i }));
    expect(await screen.findAllByText(/जमा वापसी/i)).not.toHaveLength(0);

    // 4. Scenario tab: custom empty warning, then preset run & translate
    await user.click(screen.getByRole("tab", { name: /dispute roadmap/i }));
    await user.click(await screen.findByRole("button", { name: /describe custom problem/i }));
    await user.click(screen.getByRole("button", { name: /analyze problem/i }));
    expect(await screen.findByText(/please describe your problem first/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /everyday citizen scenario/i }));
    await user.click(screen.getByRole("button", { name: /find applicable acts/i }));
    expect(await screen.findByText(/Gather agreement/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /translate roadmap/i }));

    // 5. Notice tab: draft notice, copy, translate
    await user.click(screen.getByRole("tab", { name: /legal notice draft/i }));
    await user.click(await screen.findByRole("button", { name: /draft formal legal notice/i }));
    expect(await screen.findByText(/RPAD LEGAL NOTICE/i)).toBeInTheDocument();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    await user.click(screen.getByRole("button", { name: /copy text/i }));
    expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /translate notice/i }));

    expect(fetchSpy).toHaveBeenCalled();
  }, 20000);

  it("renders CameraCaptureModal fallback when camera is unavailable and closes on Escape", async () => {
    const onClose = vi.fn();
    const onCapture = vi.fn();

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });

    render(
      <CameraCaptureModal
        open={true}
        t={UI_TRANSLATIONS_BASE.en.workspace}
        onClose={onClose}
        onCaptureFiles={onCapture}
      />
    );

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(
      await screen.findByText(/camera access was denied or no camera was detected/i)
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("sanitizes unsafe URLs and renders checkboxes read-only in MarkdownRenderer", () => {
    const md = [
      "[Safe Link](https://edaakhil.nic.in)",
      "[Unsafe Link](javascript:alert(1))",
      "- [x] Checklist item",
    ].join("\n\n");

    render(<MarkdownRenderer content={md} />);
    const safe = screen.getByRole("link", { name: "Safe Link" });
    expect(safe).toHaveAttribute("href", "https://edaakhil.nic.in");
    expect(safe).toHaveAttribute("rel", "noopener noreferrer");

    const unsafe = screen.getByText("Unsafe Link").closest("a");
    expect(unsafe?.getAttribute("href") || "").toBe("");

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("readonly");
  });

  it("translates full UI, glossary, scenarios, notice defaults & sends targetLanguage across all 4 tabs", async () => {
    const user = userEvent.setup();
    const sentPayloads: Array<{ url: string; body: Record<string, unknown> }> = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/upload") {
        return new Response(
          JSON.stringify({
            fileName: "notice.txt",
            fileCount: 1,
            text: "Legal notice under Tenancy Act for ₹60,000 security deposit refund.",
            pages: 1,
            wordCount: 11,
            type: "txt",
            validation: { status: "valid", isValidLegal: true, wordCount: 11, matchedTerms: ["legal", "notice"] },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (init?.body && typeof init.body === "string") {
        sentPayloads.push({ url, body: JSON.parse(init.body) });
      }
      if (url === "/api/simplify") {
        return new Response(JSON.stringify({ success: true, text: "### सारांश\nमराठी विश्लेषण" }), { status: 200 });
      }
      if (url === "/api/qna") {
        return new Response(JSON.stringify({ success: true, answer: "मराठी कायदेशीर उत्तर" }), { status: 200 });
      }
      if (url === "/api/scenario") {
        return new Response(JSON.stringify({ success: true, text: "मराठी कृती आराखडा" }), { status: 200 });
      }
      if (url === "/api/notice") {
        return new Response(JSON.stringify({ success: true, notice_text: "मराठी कायदेशीर नोटीस" }), { status: 200 });
      }
      return new Response("{}", { status: 404 });
    });

    renderApp();

    // Switch app language to Marathi
    await user.selectOptions(screen.getByLabelText(/app language/i), "mr");

    // Verify Marathi UI, Glossary, Scenario options, and Notice defaults
    expect(
      await screen.findByRole("button", { name: /सोप्या भाषेतील कायदेशीर शब्दकोश/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /सोप्या भाषेतील कायदेशीर शब्दकोश/i }));
    expect(await screen.findByText(/नेहमीचे कायदेशीर शब्द सोप्या शब्दांत/i)).toBeInTheDocument();

    // Upload document & run Simplifier in Marathi
    const fileInput = screen.getByLabelText(/फाइल निवडा/i);
    await user.upload(fileInput, new File(["Legal notice deposit"], "notice.txt", { type: "text/plain" }));
    await user.click(await screen.findByRole("button", { name: /दस्तऐवज सोपा करा/i }));
    expect(await screen.findByText(/मराठी विश्लेषण/i)).toBeInTheDocument();

    // Statutory Q&A accepts Hinglish/Marathi query and requests Marathi answer
    await user.click(screen.getByRole("tab", { name: /कायदेशीर प्रश्नोत्तरे/i }));
    const qInput = await screen.findByPlaceholderText(/कायदेशीर प्रश्न विचारा/i);
    await user.type(qInput, "Maza deposit kadhi milel?");
    await user.click(screen.getByRole("button", { name: /विचारा/i }));
    expect(await screen.findByText(/मराठी कायदेशीर उत्तर/i)).toBeInTheDocument();

    // Dispute Roadmap shows Marathi scenario options and requests Marathi roadmap
    await user.click(screen.getByRole("tab", { name: /तक्रार मार्गदर्शक/i }));
    expect(await screen.findByText(/घरमालकाने भाडेकरूची सुरक्षा ठेव/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /लागू कायदे व प्रक्रिया शोधा/i }));
    expect(await screen.findByText(/मराठी कृती आराखडा/i)).toBeInTheDocument();

    // Legal Notice has Marathi defaults and requests Marathi notice draft
    await user.click(screen.getByRole("tab", { name: /कायदेशीर नोटीस मसुदा/i }));
    expect(await screen.findByDisplayValue(/श्रीमती अनन्या शर्मा/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /कायदेशीर नोटीस तयार करा/i }));
    expect(await screen.findByText(/मराठी कायदेशीर नोटीस/i)).toBeInTheDocument();

    expect(sentPayloads.find((p) => p.url === "/api/simplify")?.body.targetLanguage).toBe("mr");
    expect(sentPayloads.find((p) => p.url === "/api/qna")?.body.targetLanguage).toBe("mr");
    expect(sentPayloads.find((p) => p.url === "/api/qna")?.body.userQuery).toBe("Maza deposit kadhi milel?");
    expect(sentPayloads.find((p) => p.url === "/api/scenario")?.body.targetLanguage).toBe("mr");
    expect(sentPayloads.find((p) => p.url === "/api/notice")?.body.targetLanguage).toBe("mr");
  }, 20000);
});
