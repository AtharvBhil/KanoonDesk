/**
 * Document Validation & Legal Relevance Detector for KanoonDesk
 * Detects empty/unreadable uploads and warns when a document does not relate
 * to legal notices, contracts, statutes, or citizen disputes.
 */

export type DocumentValidationStatus = "valid" | "empty" | "unrelated";

export interface DocumentValidationResult {
  status: DocumentValidationStatus;
  isValidLegal: boolean;
  wordCount: number;
  matchedTerms: string[];
  title?: string;
  message?: string;
}

const LEGAL_CORE_TERMS = [
  "act",
  "section",
  "clause",
  "agreement",
  "contract",
  "lease",
  "tenancy",
  "landlord",
  "tenant",
  "lessor",
  "lessee",
  "notice",
  "legal",
  "court",
  "tribunal",
  "commission",
  "petition",
  "appeal",
  "appellant",
  "plaintiff",
  "defendant",
  "respondent",
  "complainant",
  "advocate",
  "statutory",
  "statute",
  "jurisdiction",
  "affidavit",
  "arbitration",
  "indemnity",
  "indemnify",
  "liability",
  "warranty",
  "refund",
  "breach",
  "damages",
  "penalty",
  "cheque",
  "dishonour",
  "dishonored",
  "negotiable",
  "rti",
  "pio",
  "consumer",
  "rera",
  "fir",
  "bail",
  "posh",
  "deposit",
  "termination",
  "party",
  "parties",
  "hereinafter",
  "whereas",
  "witnesseth",
  "covenant",
  "obligation",
  "obligations",
  "compliance",
  "rpad",
  "demand",
  "dispute",
  "grievance",
  "deficiency",
  "fraud",
  "unfair",
  "magistrate",
  "injunction",
  "remuneration",
  "compensation",
  "eviction",
  "possession",
  "memorandum",
  "deed",
  "power of attorney",
  "crpc",
  "bnss",
  "ipc",
  "bns",
  "limitation",
  "redressal",
  "ombudsman",
  "under section",
  "pursuant to",
  "hereby",
  "thereof",
  "in witness",
];

const DISPUTE_EVIDENCE_TERMS = [
  "invoice",
  "order id",
  "receipt",
  "transaction",
  "utr",
  "upi",
  "bank",
  "account",
  "policy",
  "insurance",
  "claim",
  "salary",
  "employment",
  "harassment",
  "police",
  "cyber",
  "rent",
  "maintenance",
  "builder",
  "allottee",
  "developer",
];

function compileTermMatchers(terms: readonly string[]) {
  return terms.map((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return { term, regex: new RegExp(`\\b${escaped}\\b`, "i") };
  });
}

const LEGAL_CORE_MATCHERS = compileTermMatchers(LEGAL_CORE_TERMS);
const DISPUTE_EVIDENCE_MATCHERS = compileTermMatchers(DISPUTE_EVIDENCE_TERMS);

/**
 * Validates extracted document text for readability and Indian legal/dispute relevance.
 */
export function validateLegalDocument(
  rawText: string,
  fileName: string = "Document"
): DocumentValidationResult {
  const trimmed = (rawText || "").trim();
  const words = trimmed ? trimmed.split(/\s+/) : [];
  const wordCount = words.length;

  // 1. Empty or unreadable document check
  if (
    !trimmed ||
    trimmed.startsWith("Error extracting PDF:") ||
    wordCount < 8
  ) {
    return {
      status: "empty",
      isValidLegal: false,
      wordCount,
      matchedTerms: [],
      title: "Empty or Unreadable Document",
      message:
        wordCount === 0
          ? `No readable text could be extracted from "${fileName}". Please upload a non-empty PDF/TXT file (scanned image-only PDFs are not readable without OCR) or paste your legal clauses directly.`
          : `"${fileName}" contains only ${wordCount} word(s) and does not have enough text for legal analysis. Please upload a complete legal notice, agreement, or dispute document.`,
    };
  }

  const lower = trimmed.toLowerCase();
  const matchedCore = LEGAL_CORE_MATCHERS.filter((m) => m.regex.test(lower)).map(
    (m) => m.term
  );
  const matchedEvidence = DISPUTE_EVIDENCE_MATCHERS.filter((m) =>
    m.regex.test(lower)
  ).map((m) => m.term);

  const allMatched = Array.from(new Set([...matchedCore, ...matchedEvidence]));

  // Require at least 2 core legal terms, OR 1 core legal term + 2 dispute/evidence terms
  const isLegal =
    matchedCore.length >= 2 ||
    (matchedCore.length >= 1 && matchedEvidence.length >= 2);

  if (!isLegal) {
    return {
      status: "unrelated",
      isValidLegal: false,
      wordCount,
      matchedTerms: allMatched,
      title: "Uploaded Document Is Not Related to Legal Notices or Disputes",
      message: `"${fileName}" (${wordCount.toLocaleString()} words) does not appear to be a legal notice, contract, statutory act, or dispute document. KanoonDesk is built specifically for legal and dispute matters — please upload a relevant legal document or proceed only if you are sure.`,
    };
  }

  return {
    status: "valid",
    isValidLegal: true,
    wordCount,
    matchedTerms: allMatched.slice(0, 8),
  };
}
