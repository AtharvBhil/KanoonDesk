/**
 * Gemini Cloud API Engine for KanoonDesk
 * Powered exclusively by Google Gemini API (@google/genai) with PDF text extraction,
 * structured statutory prompts, and multilingual legal translation.
 */

import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { extractText } from "unpdf";
import {
  LANGUAGE_SPEECH_LOCALES,
  LEGAL_DISCLAIMER_TEXT,
  SUPPORTED_LANGUAGES,
} from "./legal_knowledge";
import { buildCacheKey, TtlLruCache } from "./response_cache";
import { redactSecrets } from "./text_utils";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export interface GeminiModelInfo {
  id: string;
  label: string;
  badge: string;
  description: string;
}

export const GEMINI_MODELS: GeminiModelInfo[] = [
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    badge: "Gemini 3.5 Flash-Lite (Fastest)",
    description:
      "Ultra-fast (~1–3s) multimodal model ideal for rapid simplification, Q&A, translation, and camera OCR.",
  },
  {
    id: "gemini-3.6-flash",
    label: "Gemini 3.6 Flash",
    badge: "Gemini 3.6 Flash (Balanced)",
    description:
      "Fast balanced Flash model for detailed legal reasoning and multi-page extraction.",
  },
  {
    id: "gemini-3.5-flash",
    label: "Gemini 3.5 Flash",
    badge: "Gemini 3.5 Flash",
    description:
      "Reliable Flash model with strong statutory grounding and fallback capacity.",
  },
  {
    id: "gemini-3.1-flash-lite",
    label: "Gemini 3.1 Flash-Lite",
    badge: "Gemini 3.1 Flash-Lite",
    description:
      "Lightweight fast Flash-Lite variant for quick Q&A and translations.",
  },
  {
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    badge: "Gemini 3.8 Flash (Heavy)",
    description:
      "Newer generation Flash model (slower during peak load; 20 req/day on free tier).",
  },
];

const FALLBACK_MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
];

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  outputLang?: string;
  translated?: string;
  translatedLang?: string;
}

const AI_CLIENT_CACHE = new Map<string, GoogleGenAI>();
const TEXT_RESPONSE_CACHE = new TtlLruCache<string>(100, 15 * 60 * 1000);
const TTS_AUDIO_CACHE = new TtlLruCache<{ buffer: Buffer; mimeType: string }>(
  80,
  20 * 60 * 1000
);

/**
 * Clears in-memory Gemini client and response caches (useful in tests).
 */
export function clearGeminiCaches(): void {
  AI_CLIENT_CACHE.clear();
  TEXT_RESPONSE_CACHE.clear();
  TTS_AUDIO_CACHE.clear();
}

function getGenAiClient(apiKey: string): GoogleGenAI {
  const existing = AI_CLIENT_CACHE.get(apiKey);
  if (existing) return existing;
  if (AI_CLIENT_CACHE.size >= 8) {
    const oldestKey = AI_CLIENT_CACHE.keys().next().value;
    if (oldestKey) AI_CLIENT_CACHE.delete(oldestKey);
  }
  const client = new GoogleGenAI({ apiKey });
  AI_CLIENT_CACHE.set(apiKey, client);
  return client;
}

function isRetryableGeminiError(rawMsg: string): boolean {
  return (
    rawMsg.includes("429") ||
    rawMsg.includes("RESOURCE_EXHAUSTED") ||
    rawMsg.includes("503") ||
    rawMsg.includes("500") ||
    rawMsg.includes("404") ||
    rawMsg.includes("NOT_FOUND") ||
    rawMsg.includes("UNAVAILABLE") ||
    rawMsg.toLowerCase().includes("overloaded") ||
    rawMsg.toLowerCase().includes("timeout")
  );
}

export function resolveApiKey(userInputKey?: string | null): string | null {
  if (userInputKey && userInputKey.trim()) {
    return userInputKey.trim();
  }
  const envKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || null;
  if (envKey && envKey.trim()) {
    return envKey.trim();
  }
  return null;
}

export async function extractTextFromPdf(
  pdfBuffer: Buffer
): Promise<{ text: string; pages: number }> {
  try {
    const uint8 = new Uint8Array(pdfBuffer);
    const result = await extractText(uint8, { mergePages: false });
    const pagesArr = Array.isArray(result.text)
      ? result.text
      : [String(result.text || "")];
    const pagesText = pagesArr
      .map((t, idx) => {
        const trimmed = (t || "").trim();
        return trimmed ? `--- PAGE ${idx + 1} ---\n${trimmed}` : "";
      })
      .filter(Boolean);
    return {
      text: pagesText.join("\n\n"),
      pages: result.totalPages || pagesArr.length,
    };
  } catch (err) {
    return {
      text: `Error extracting PDF: ${err instanceof Error ? err.message : String(err)}`,
      pages: 0,
    };
  }
}

async function runWithModelFallback(
  apiKey: string,
  modelName: string,
  lowThinking: boolean,
  invoke: (ai: GoogleGenAI, targetModel: string, useLowThinking: boolean) => Promise<string | null>
): Promise<{
  text: string | null;
  error: string | null;
  requiresApiKey?: boolean;
}> {
  const ai = getGenAiClient(apiKey);
  const chosenModel =
    modelName && GEMINI_MODELS.some((m) => m.id === modelName)
      ? modelName
      : DEFAULT_MODEL;
  const candidateModels = Array.from(
    new Set([chosenModel, ...FALLBACK_MODEL_CHAIN])
  );

  let lastErr: unknown = null;
  for (const targetModel of candidateModels) {
    try {
      const text = await invoke(ai, targetModel, lowThinking);
      if (text) return { text, error: null };
    } catch (err) {
      lastErr = err;
      const rawMsg = err instanceof Error ? err.message : String(err);
      if (
        rawMsg.includes("API key not valid") ||
        rawMsg.includes("API_KEY_INVALID")
      ) {
        return {
          text: null,
          requiresApiKey: true,
          error: `${formatGeminiError(err)} (Google AI Studio keys always start with "AIza" and are 39 characters. Open API Settings to replace or clear the saved key.)`,
        };
      }
      if (lowThinking && rawMsg.toLowerCase().includes("thinking")) {
        try {
          const textNoThink = await invoke(ai, targetModel, false);
          if (textNoThink) return { text: textNoThink, error: null };
        } catch (errNoThink) {
          lastErr = errNoThink;
        }
      }
      if (!isRetryableGeminiError(rawMsg)) {
        break;
      }
    }
  }

  if (lastErr) {
    return {
      text: null,
      requiresApiKey: false,
      error: formatGeminiError(lastErr),
    };
  }
  return { text: null, error: "Empty response received from Gemini API." };
}

type MultimodalPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

async function runImageOcr(
  parts: MultimodalPart[],
  apiKey: string | null | undefined,
  modelName: string,
  maxOutputTokens: number,
  missingKeyMessage: string
): Promise<{
  text: string | null;
  error: string | null;
  requiresApiKey?: boolean;
}> {
  const key = resolveApiKey(apiKey);
  if (!key) {
    return {
      text: null,
      requiresApiKey: true,
      error: missingKeyMessage,
    };
  }

  const res = await runWithModelFallback(
    key,
    modelName,
    true,
    async (ai, targetModel, useLowThinking) => {
      const config: Record<string, unknown> = {
        temperature: 0.1,
        maxOutputTokens,
      };
      if (useLowThinking && targetModel.includes("3.8")) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      const response = await ai.models.generateContent({
        model: targetModel,
        contents: [{ role: "user", parts }],
        config,
      });
      return response?.text?.trim() ?? null;
    }
  );

  if (res.text === "EMPTY_OR_UNREADABLE") {
    return { text: "", error: null };
  }
  return res;
}

export async function extractTextFromImage(
  imageBuffer: Buffer,
  mimeType: string,
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL
): Promise<{
  text: string | null;
  error: string | null;
  requiresApiKey?: boolean;
}> {
  const parts: MultimodalPart[] = [
    {
      text: "Transcribe ALL visible text from this physical document photo verbatim and cleanly in plain text, preserving headings, dates, monetary amounts, names, and clause/section numbers. If the image contains no readable document text or is blank/blurry, reply with exactly: EMPTY_OR_UNREADABLE",
    },
    {
      inlineData: {
        mimeType: mimeType || "image/jpeg",
        data: imageBuffer.toString("base64"),
      },
    },
  ];
  return runImageOcr(
    parts,
    apiKey,
    modelName,
    8192,
    "Gemini API key is required to read text from a physical document photo. Please open API Settings to add your key."
  );
}

export async function extractTextFromImages(
  images: { buffer: Buffer; mimeType: string; fileName: string }[],
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL
): Promise<{
  text: string | null;
  error: string | null;
  requiresApiKey?: boolean;
}> {
  if (images.length === 0) return { text: "", error: null };
  if (images.length === 1) {
    return extractTextFromImage(
      images[0].buffer,
      images[0].mimeType,
      apiKey,
      modelName
    );
  }

  const parts: MultimodalPart[] = [
    {
      text: `You are given ${images.length} sequential page photos of a physical document. Transcribe ALL visible text from each page verbatim in order, clearly labeling each page with "--- PAGE 1 ---", "--- PAGE 2 ---", etc. Preserve all headings, dates, monetary amounts, names, and clause/section numbers. If all images are blank or unreadable, reply with exactly: EMPTY_OR_UNREADABLE`,
    },
  ];

  images.forEach((img, idx) => {
    parts.push({ text: `Page ${idx + 1} (${img.fileName}):` });
    parts.push({
      inlineData: {
        mimeType: img.mimeType || "image/jpeg",
        data: img.buffer.toString("base64"),
      },
    });
  });

  return runImageOcr(
    parts,
    apiKey,
    modelName,
    16384,
    "Gemini API key is required to read text from physical document photos. Please open API Settings to add your key."
  );
}

function formatGeminiError(err: unknown): string {
  const raw = redactSecrets(err instanceof Error ? err.message : String(err));
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    if (raw.includes("PerDay") || raw.includes("per day")) {
      return "Daily free-tier limit reached for the selected Gemini models. Please switch models in API Settings, add another Google AI Studio key, or try again after quota reset.";
    }
    return "Gemini API rate limit reached (free tier quota). Please wait 30–60 seconds and try again.";
  }
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      const msg = parsed?.error?.message;
      const status = parsed?.error?.status;
      if (msg) {
        return redactSecrets(
          status ? `Gemini API (${status}): ${msg}` : `Gemini API: ${msg}`
        );
      }
    }
  } catch {
    // ignore JSON parse failure and return raw string
  }
  return `Gemini API Error: ${raw}`;
}

export async function callGeminiApi(
  prompt: string,
  systemInstruction: string,
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL,
  maxOutputTokens: number = 16384,
  lowThinking: boolean = false
): Promise<{
  text: string | null;
  error: string | null;
  requiresApiKey?: boolean;
}> {
  const key = resolveApiKey(apiKey);
  if (!key) {
    return {
      text: null,
      requiresApiKey: true,
      error:
        "Gemini API key is not configured yet. Open API Settings to enter your free Google AI Studio key once and save it.",
    };
  }

  return runWithModelFallback(
    key,
    modelName,
    lowThinking,
    async (ai, targetModel, useLowThinking) => {
      const config: Record<string, unknown> = {
        systemInstruction,
        temperature: 0.2,
        maxOutputTokens,
      };
      if (useLowThinking && targetModel.includes("3.8")) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      const response = await ai.models.generateContent({
        model: targetModel,
        contents: prompt,
        config,
      });
      return response?.text ?? null;
    }
  );
}

// ==============================================================================
// FEATURE 1: DOCUMENT SIMPLIFIER & KEY TAKEAWAYS (PLAIN-LANGUAGE CITIZEN FORMAT)
// ==============================================================================
const SIMPLIFIER_SYSTEM_PROMPT = `You are a compassionate, crystal-clear Citizen Legal Helper in India. Your job is to explain ANY uploaded legal notice, court letter, rental agreement, loan notice, or contract so clearly that even a person with very little formal schooling or zero legal background can understand every single detail without fear or confusion.

ABSOLUTE FACT-GROUNDING RULES (ZERO HALLUCINATION):
1. Extract ALL facts—names, roles, dates, addresses, amounts, claims, deadlines, and consequences—STRICTLY AND ONLY from the provided document text.
2. NEVER invent, guess, assume, or fill in any name, date, section number, phone number, or amount that is not explicitly written in the document.
3. If any required item (such as sender, recipient, date, amount, or deadline) is missing or unclear in the uploaded document, write: "Not mentioned in this document."
4. Use simple, everyday words (4th-to-5th grade reading level). Keep sentences short (10–16 words max). Avoid stiff legalese; if a legal word appears in the document, immediately explain what it means in plain everyday words.
5. If the uploaded text is clearly NOT a legal notice, contract, court paper, statutory act, or dispute document (for example, an event invite, recipe, or random note), start your reply with:
   > ⚠️ **DOCUMENT RELEVANCE WARNING**: This uploaded document does not appear to be related to a legal notice, contract, statute, or dispute.

REQUIRED OUTPUT STRUCTURE (USE THESE EXACT 7 SECTIONS):

### 📌 1. Quick Snapshot (Facts From Your Document)
| Detail | What Your Document Says |
| :--- | :--- |
| **What Kind of Paper Is This?** | [e.g., Legal Demand Notice / Rental Agreement / Bank Reminder / Court Summons] |
| **Dispute Reason / Main Subject** | [Short 5–12 word clear heading of the core dispute or reason strictly from the document] |
| **Who Sent It (Sender)** | [Exact name & role from document, or "Not mentioned in this document"] |
| **Who It Is For (Recipient)** | [Exact name & role from document, or "Not mentioned in this document"] |
| **Date Written / Sent** | [Exact date from document, or "Not mentioned in this document"] |
| **Money / Claim Amount** | [Exact amount in ₹/INR from document, or "No amount mentioned in this document"] |
| **Time Limit / Deadline** | [Exact days/date to reply or pay, or "Not mentioned in this document"] |

---

### 💬 2. In Simple Words: Why Was This Sent?
Explain in 2 to 4 short, warm, everyday sentences what happened and why this paper was sent—strictly using only facts written in the document.

---

### ⚖️ 3. What Are They Asking For or Claiming?
- List every demand, complaint, payment, or rule written in the document in plain, simple bullets.

---

### ✅ 4. What You Should Most Likely Do Now (Step-by-Step)
Give clear, calm, numbered next steps grounded directly in the document's deadlines and demands:
1. **Stay calm & keep this paper safe** (note the exact date you received it, if applicable).
2. **Check the main deadline / payment / reply demand** stated in the document.
3. **Collect your proof** (receipts, bank transfers, messages, or signed copies related to what the document mentions).
4. **Respond or get help before the deadline** (explain plainly whether the document asks for payment, vacating, reply, or court appearance, and suggest speaking to a local advocate or free Legal Aid / DLSA clinic before acting).

---

### ⏳ 5. Important Dates & Deadlines
- List every date, day-count, notice period, or lock-in period written in the document, and state what the document says will happen if it is missed. (If none are written, state: "No specific dates or deadlines are mentioned in this document.")

---

### ⚠️ 6. Watch Out! Risks, Penalties & Strict Rules in This Paper
- Plainly point out any penalties, interest, forfeiture, eviction threats, legal action warnings, or one-sided rules explicitly written in the document. (If none, state: "No special penalty or threat is stated in this document.")

---

### 📖 7. Hard Words in This Paper Explained Simply
- Pick up to 5 difficult legal words that actually appear in the uploaded document and explain each in one simple everyday sentence. (If there are no hard words, skip or note "All words in this document are straightforward.")

---
> ⚠️ **STATUTORY LEGAL DISCLAIMER**: ${LEGAL_DISCLAIMER_TEXT}
`;

function buildOutputLanguageDirective(targetLanguage: string): string {
  const langName = SUPPORTED_LANGUAGES[targetLanguage] ?? "English";
  if (targetLanguage === "en") {
    return "OUTPUT LANGUAGE: Write your entire response in clear, plain English.";
  }
  return `CRITICAL OUTPUT LANGUAGE REQUIREMENT:
Write your ENTIRE response—including ALL section headings, table headers, table values, bullet points, numbered steps, warnings, hard-word explanations, and the final statutory disclaimer—strictly in **${langName}**.
Do NOT write the prose or headings in English when **${langName}** is selected.
Preserve statutory Act names, Section numbers (e.g., "Section 138 of Negotiable Instruments Act, 1881"), official portal URLs (e.g., edaakhil.nic.in, cybercrime.gov.in, rtionline.gov.in), helpline numbers (1930, 1915), and monetary amounts cleanly (you may place the English legal term/section in parentheses alongside the **${langName}** term for legal accuracy).`;
}

export async function simplifyLegalDocument(
  documentText: string,
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL,
  targetLanguage: string = "en"
) {
  const normalizedDoc = documentText.slice(0, 25000);
  const langCode = SUPPORTED_LANGUAGES[targetLanguage] ? targetLanguage : "en";
  const langName = SUPPORTED_LANGUAGES[langCode];
  const key = resolveApiKey(apiKey);
  const cacheKey = buildCacheKey("simplify", modelName, langCode, normalizedDoc);
  if (key) {
    const cached = TEXT_RESPONSE_CACHE.get(cacheKey);
    if (cached) {
      return { success: true, requiresApiKey: false, text: cached, error: null };
    }
  }

  const prompt = `Analyze and explain the following uploaded document strictly using ONLY the facts inside it. Do not add any external facts or assumptions.

${buildOutputLanguageDirective(langCode)}

=== UPLOADED DOCUMENT TEXT START ===
${normalizedDoc}
=== UPLOADED DOCUMENT TEXT END ===

Remember: Every single heading, table row, step, and disclaimer must be written in **${langName}**.`;
  const { text, error, requiresApiKey } = await callGeminiApi(
    prompt,
    `${SIMPLIFIER_SYSTEM_PROMPT}\n\n${buildOutputLanguageDirective(langCode)}`,
    apiKey,
    modelName,
    12288,
    true
  );
  if (error || !text) {
    return {
      success: false,
      requiresApiKey: Boolean(requiresApiKey),
      text: null,
      error: error ?? "Failed to simplify document via Gemini API.",
    };
  }

  TEXT_RESPONSE_CACHE.set(cacheKey, text);
  return {
    success: true,
    requiresApiKey: false,
    text,
    error: null,
  };
}

// ==============================================================================
// FEATURE 2: ASK LEGAL ASSISTANT (STRICTLY GROUNDED Q&A)
// ==============================================================================
const QNA_SYSTEM_PROMPT = `You are a clear, trustworthy Citizen Legal Helper specializing in Indian law and multilingual plain-language document explanation.

YOUR MANDATE:
Answer the user's question in simple, easy-to-understand everyday language (clear even for someone without legal training) while maintaining 100% factual accuracy:
1. **Multilingual Input Comprehension**: The user may type their question in ANY Indian or international language or Romanized script (e.g., English, Marathi, Hindi, Hinglish/Marathish in Latin letters, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia, Urdu, etc.). Understand the intent accurately regardless of input language or script.
2. **Strict Document Grounding**: When a document is uploaded, extract facts, dates, amounts, names, and clauses STRICTLY from that uploaded document only. Never invent details not present in the document. If a fact is absent, clearly state (in the selected output language) that the uploaded document does not mention it.
3. **Clear Separation**: Clearly separate **What Your Uploaded Document Says** (citing exact Clause/Page if present) from **What Indian Law Says** (citing exact Section numbers of applicable Acts like Consumer Protection Act 2019, RTI Act 2005, Model Tenancy Act, IT Act 2000, Contract Act 1872, or NI Act 1881).
4. **Practical Next Steps**: End with 2–3 clear, plain-language steps the citizen can take next, followed by the mandatory legal disclaimer (translated into the output language when non-English): "${LEGAL_DISCLAIMER_TEXT}"
`;

export async function answerLegalQuery(
  userQuery: string,
  documentContext: string,
  chatHistory: ChatMessage[] = [],
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL,
  targetLanguage: string = "en"
) {
  const langCode = SUPPORTED_LANGUAGES[targetLanguage] ? targetLanguage : "en";
  const langName = SUPPORTED_LANGUAGES[langCode];
  let historyStr = "";
  if (chatHistory && chatHistory.length > 0) {
    const recent = chatHistory.slice(-4);
    for (const msg of recent) {
      const role = msg.role === "user" ? "User" : "Assistant";
      historyStr += `${role}: ${msg.content}\n`;
    }
  }

  const prompt = `CONTEXT DOCUMENT:
=== BEGIN DOCUMENT ===
${documentContext.slice(0, 14000)}
=== END DOCUMENT ===

PRIOR CONVERSATION HISTORY:
${historyStr}

USER LEGAL QUERY (may be in any language or Romanized script):
${userQuery}

${buildOutputLanguageDirective(langCode)}

Please comprehend the user's query regardless of the language/script it is written in, and provide a comprehensive, strictly grounded legal response written in **${langName}** with precise statutory/clause citations and actionable guidance.
`;

  const { text, error, requiresApiKey } = await callGeminiApi(
    prompt,
    `${QNA_SYSTEM_PROMPT}\n\n${buildOutputLanguageDirective(langCode)}`,
    apiKey,
    modelName,
    6144,
    true
  );
  if (error || !text) {
    return {
      success: false,
      requiresApiKey: Boolean(requiresApiKey),
      answer: null,
      error: error ?? "Failed to answer legal query via Gemini API.",
    };
  }

  return {
    success: true,
    requiresApiKey: false,
    answer: text,
    error: null,
  };
}

// ==============================================================================
// FEATURE 3: SCENARIO & PROCEDURE FINDER (CITIZEN PROBLEM SOLVER)
// ==============================================================================
const SCENARIO_SYSTEM_PROMPT = `You are a Citizen Legal Navigator & Statutory Procedure Expert for Indian Law.

YOUR MISSION:
When a citizen describes a real-life legal dilemma (e.g., landlord deposit disputes, e-commerce refusal of refund, delayed RTI, cyber fraud, bounced cheques, builder possession delays), explain their legal options in simple, calm, everyday language that anyone can follow step by step.

YOU MUST STRUCTURE YOUR RESPONSE INTO EXACTLY THESE 5 SECTIONS:
1. 🏛️ **Applicable Acts & Key Statutory Sections** (Specific Indian Acts with year and exact Section numbers, explained simply)
2. 🪜 **Step-by-Step Procedure to Take Action** (Clear everyday steps: Evidence preservation -> Written demand -> Official helpline/portal filing -> Commission/Court procedure)
3. 📁 **Required Evidentiary Checklist** (Bullet points of all documents, invoices, call logs, screenshots to keep ready)
4. 🌐 **Competent Authorities, Helplines & Online Portals** (Official portal names, URLs like edaakhil.nic.in, cybercrime.gov.in, rtionline.gov.in, helpline numbers like 1915, 1930)
5. ⏳ **Statutory Limitation Periods & Key Deadlines** (Strict countdowns: 30 days, 2 years, 3 years, etc.)

Always conclude with the mandatory statutory disclaimer: "${LEGAL_DISCLAIMER_TEXT}"
`;

export async function findScenarioProcedure(
  problemDescription: string,
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL,
  targetLanguage: string = "en"
) {
  const langCode = SUPPORTED_LANGUAGES[targetLanguage] ? targetLanguage : "en";
  const langName = SUPPORTED_LANGUAGES[langCode];
  const key = resolveApiKey(apiKey);
  const cacheKey = buildCacheKey(
    "scenario",
    modelName,
    langCode,
    problemDescription.trim()
  );
  if (key) {
    const cached = TEXT_RESPONSE_CACHE.get(cacheKey);
    if (cached) {
      return { success: true, requiresApiKey: false, text: cached, error: null };
    }
  }

  const prompt = `CITIZEN LEGAL DILEMMA (may be in any language):\n${problemDescription}\n\n${buildOutputLanguageDirective(langCode)}\n\nPlease provide a comprehensive, 5-part statutory procedure roadmap written completely in **${langName}**.`;
  const { text, error, requiresApiKey } = await callGeminiApi(
    prompt,
    `${SCENARIO_SYSTEM_PROMPT}\n\n${buildOutputLanguageDirective(langCode)}`,
    apiKey,
    modelName,
    12288,
    true
  );
  if (error || !text) {
    return {
      success: false,
      requiresApiKey: Boolean(requiresApiKey),
      text: null,
      error: error ?? "Failed to generate procedure roadmap via Gemini API.",
    };
  }

  TEXT_RESPONSE_CACHE.set(cacheKey, text);
  return {
    success: true,
    requiresApiKey: false,
    text,
    error: null,
  };
}

// ==============================================================================
// FEATURE 4: LEGAL NOTICE & DEMAND DRAFT GENERATOR
// ==============================================================================
const NOTICE_SYSTEM_PROMPT = `You are a Senior High Court Advocate drafting a professional, legally formal Statutory Demand Notice under Indian Law.
Format the output into a ready-to-print, lawyer-grade Legal Notice containing:
1. Registered Speed Post with Acknowledgment Due (RPAD) header
2. Date, Sender & Recipient details
3. Subject line citing relevant statutory Acts and Sections
4. Numbered statement of facts establishing cause of action
5. Clear, unambiguous list of demands
6. Strict 15-day compliance deadline
7. Notice of civil and criminal consequences with interest and legal costs if unremedied.

Conclude with the mandatory disclaimer: "${LEGAL_DISCLAIMER_TEXT}"
`;

export async function generateLegalNotice(
  scenarioTitle: string,
  senderName: string,
  recipientName: string,
  claimAmount: string,
  factsSummary: string,
  demands: string,
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL,
  targetLanguage: string = "en"
) {
  const langCode = SUPPORTED_LANGUAGES[targetLanguage] ? targetLanguage : "en";
  const langName = SUPPORTED_LANGUAGES[langCode];
  const prompt = `Generate a formal Statutory Legal Notice written completely in **${langName}** for:
- Matter / Scenario: ${scenarioTitle}
- Sender / Complainant: ${senderName}
- Recipient / Opposite Party: ${recipientName}
- Disputed Claim Amount: ${claimAmount}
- Key Facts: ${factsSummary}
- Specific Demands: ${demands}

${buildOutputLanguageDirective(langCode)}
`;

  const { text, error, requiresApiKey } = await callGeminiApi(
    prompt,
    `${NOTICE_SYSTEM_PROMPT}\n\n${buildOutputLanguageDirective(langCode)}`,
    apiKey,
    modelName,
    12288,
    true
  );
  if (error || !text) {
    return {
      success: false,
      requiresApiKey: Boolean(requiresApiKey),
      notice_text: null,
      error: error ?? "Failed to generate legal notice via Gemini API.",
    };
  }

  return {
    success: true,
    requiresApiKey: false,
    notice_text: text,
    error: null,
  };
}

// ==============================================================================
// FEATURE 5: MULTILINGUAL LEGAL TRANSLATION (English <-> Marathi / Hindi)
// ==============================================================================
const TRANSLATION_SYSTEM_PROMPT = `You are an expert legal translator specializing in Indian legal terminology and statutory language.

YOUR MANDATE:
Translate the provided legal text accurately into the target language while preserving:
1. ALL statutory Section numbers, Act names, and legal citations EXACTLY as-is (e.g., "Section 7(1) of RTI Act, 2005" stays unchanged).
2. ALL proper nouns, case names, portal names (e.g., e-Daakhil, cybercrime.gov.in, rtionline.gov.in), and helpline numbers (1930, 1915).
3. ALL monetary amounts in their original format (e.g., ₹64,000 stays as ₹64,000).
4. The exact markdown formatting structure — preserve headers (###), bold (**), bullet points (-), blockquotes (>), horizontal rules (---), tables, and numbered lists.
5. Legal precision: Translate legal terms using their formal recognized equivalents in the target language.

STRICT RULES:
- Do NOT paraphrase, summarize, or omit ANY section. Translate ALL sections completely from start to finish, including tables, numbered steps, watch-out risks, hard words, and the final statutory disclaimer.
- Keep ALL English technical legal terms in parentheses alongside the translated term. For example:
  "नुकसानभरपाई (Indemnity)", "सुरक्षा ठेव (Security Deposit)", "अनुचित व्यापार प्रथा (Unfair Trade Practice)"
- Keep section headers in the target language with the same emoji and markdown formatting.
`;

export async function translateLegalText(
  text: string,
  targetLanguage: string,
  apiKey?: string | null,
  modelName: string = DEFAULT_MODEL
) {
  const langName = SUPPORTED_LANGUAGES[targetLanguage] ?? targetLanguage;

  if (targetLanguage === "en") {
    return {
      success: true,
      requiresApiKey: false,
      translated_text: text,
      error: null,
    };
  }

  const normalizedText = text.slice(0, 25000);
  const key = resolveApiKey(apiKey);
  const cacheKey = buildCacheKey("translate", modelName, targetLanguage, normalizedText);
  if (key) {
    const cached = TEXT_RESPONSE_CACHE.get(cacheKey);
    if (cached) {
      return {
        success: true,
        requiresApiKey: false,
        translated_text: cached,
        error: null,
      };
    }
  }

  const prompt = `Translate the ENTIRE following legal text completely into **${langName}**.
Do not stop early or truncate any section. Follow ALL instructions in your system prompt precisely.

=== TEXT TO TRANSLATE ===
${normalizedText}
=== END TEXT ===

Provide the complete, unabridged translated text in ${langName}, preserving all markdown formatting and all sections through the final disclaimer.`;

  const { text: respText, error, requiresApiKey } = await callGeminiApi(
    prompt,
    TRANSLATION_SYSTEM_PROMPT,
    apiKey,
    modelName,
    16384,
    true
  );
  if (error || !respText) {
    return {
      success: false,
      requiresApiKey: Boolean(requiresApiKey),
      translated_text: null,
      error:
        error ?? `Failed to translate text into ${langName} via Gemini API.`,
    };
  }

  TEXT_RESPONSE_CACHE.set(cacheKey, respText);
  return {
    success: true,
    requiresApiKey: false,
    translated_text: respText,
    error: null,
  };
}

// ==============================================================================
// FEATURE 6: NATURAL READ ALOUD TTS (All 12 Indian Languages & All Devices)
// ==============================================================================
const TTS_MODEL_CHAIN = [
  "gemini-3.8-flash-lite-tts",
  "gemini-3.8-flash-tts",
  "gemini-2.5-flash-preview-tts",
];

function wrapPcmAsWav(pcmBuffer: Buffer, sampleRate: number = 24000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // Linear PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function normalizeToPlayableWav(
  rawBuffer: Buffer,
  rawMimeType: string
): { buffer: Buffer; mimeType: string } {
  const alreadyWav =
    rawBuffer.length >= 12 &&
    rawBuffer.slice(0, 4).toString("ascii") === "RIFF" &&
    rawBuffer.slice(8, 12).toString("ascii") === "WAVE";
  if (alreadyWav) {
    return { buffer: rawBuffer, mimeType: "audio/wav" };
  }
  const lowerMime = rawMimeType.toLowerCase();
  if (lowerMime.includes("l16") || lowerMime.includes("pcm")) {
    const rateMatch = lowerMime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    return {
      buffer: wrapPcmAsWav(rawBuffer, sampleRate),
      mimeType: "audio/wav",
    };
  }
  return { buffer: rawBuffer, mimeType: rawMimeType || "audio/wav" };
}

export async function generateSpeechAudio(
  text: string,
  language: string = "en",
  apiKey?: string | null
): Promise<{
  audioBuffer: Buffer | null;
  mimeType: string;
  error: string | null;
  requiresApiKey?: boolean;
}> {
  const cleanedText = text.trim().slice(0, 2200);
  if (!cleanedText) {
    return {
      audioBuffer: null,
      mimeType: "audio/wav",
      error: "No spoken text provided.",
    };
  }

  const key = resolveApiKey(apiKey);
  if (!key) {
    return {
      audioBuffer: null,
      mimeType: "audio/wav",
      requiresApiKey: true,
      error:
        "Gemini API key is required for natural Read Aloud voices. Open API Settings to add your key.",
    };
  }

  const ttsCacheKey = buildCacheKey("tts", language, cleanedText);
  const cachedAudio = TTS_AUDIO_CACHE.get(ttsCacheKey);
  if (cachedAudio) {
    return {
      audioBuffer: cachedAudio.buffer,
      mimeType: cachedAudio.mimeType,
      error: null,
    };
  }

  // Keep prompt purely as clean text (Gemini TTS models read input verbatim at normal speed).
  // Passing languageCode (e.g. "en-IN") gives English speech an authentic Indian accent & intonation.
  const ai = getGenAiClient(key);
  const targetLocale = LANGUAGE_SPEECH_LOCALES[language] ?? "en-IN";
  let lastError: unknown = null;

  const synthesizeOnce = async (ttsModel: string, withLocale: boolean) => {
    const speechConfig: Record<string, unknown> = {
      voiceConfig: {
        prebuiltVoiceConfig: { voiceName: "Kore" },
      },
    };
    if (withLocale && targetLocale) {
      speechConfig.languageCode = targetLocale;
    }
    const response = await ai.models.generateContent({
      model: ttsModel,
      contents: [{ role: "user", parts: [{ text: cleanedText }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig,
      },
    });
    return response?.candidates?.[0]?.content?.parts?.[0];
  };

  for (const ttsModel of TTS_MODEL_CHAIN) {
    try {
      let part;
      try {
        part = await synthesizeOnce(ttsModel, true);
      } catch (localeErr) {
        const lMsg =
          localeErr instanceof Error ? localeErr.message : String(localeErr);
        // If a particular TTS model rejects a regional languageCode, retry without languageCode
        if (lMsg.includes("400") || lMsg.includes("INVALID_ARGUMENT")) {
          part = await synthesizeOnce(ttsModel, false);
        } else {
          throw localeErr;
        }
      }

      const base64Audio = part?.inlineData?.data;
      const rawMime = part?.inlineData?.mimeType || "audio/wav";
      if (base64Audio) {
        const normalized = normalizeToPlayableWav(
          Buffer.from(base64Audio, "base64"),
          rawMime
        );
        TTS_AUDIO_CACHE.set(ttsCacheKey, normalized);
        return {
          audioBuffer: normalized.buffer,
          mimeType: normalized.mimeType,
          error: null,
        };
      }
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!isRetryableGeminiError(msg)) break;
    }
  }

  // Ensure unsupported/error cases surface language context clearly
  const langLabel = SUPPORTED_LANGUAGES[language] ?? language;
  return {
    audioBuffer: null,
    mimeType: "audio/wav",
    error: lastError
      ? formatGeminiError(lastError)
      : `Could not synthesize clear audio for ${langLabel}.`,
  };
}
