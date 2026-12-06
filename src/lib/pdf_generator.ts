/**
 * PDF Generator Module for KanoonDesk
 * Generates clean, legible, non-overlapping A4 PDF documents in Times New Roman
 * (plus matching Noto Serif Indic & Naskh Urdu fonts for regional scripts),
 * complete with KanoonDesk branding, Scale of Justice vector logo, full tab content,
 * and an end-of-document warning advising users to consult a licensed advocate.
 */

import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { SUPPORTED_LANGUAGES } from "./legal_knowledge";

const BRAND_NAVY = "#182D4F";
const BRAND_DARK = "#141923";
const BRAND_GOLD = "#C59B27";
const HEADING_BLUE = "#1E3A6D";
const BODY_TEXT = "#111827";
const MUTED_TEXT = "#475569";
const WARNING_BG = "#FFFBEB";
const WARNING_BORDER = "#D97706";
const WARNING_TITLE = "#92400E";
const WARNING_BODY = "#78350F";

function stripEmoji(text: string): string {
  return (
    text
      .split("•")
      .join("-")
      // Remove ZWJ emoji sequences & standalone emojis/pictographs across all Unicode blocks (incl. U+23F3 hourglass)
      .replace(/\p{Extended_Pictographic}(?:[\uFE0E\uFE0F\u20E3]|\u200D\p{Extended_Pictographic})*/gu, "")
      .replace(/\p{Emoji_Presentation}/gu, "")
      .replace(/[\u2300-\u27BF\uFE00-\uFE0F\u20E3]/g, "")
      .replace(/[\u{10000}-\u{10FFFF}]/gu, "")
      .replace(/[ \t]{2,}/g, " ")
      .trim()
  );
}

function isDisclaimerOrDividerLine(line: string): boolean {
  const clean = stripEmoji(line).replace(/^[>\s*_-]+/, "").trim();
  if (!clean) return true;
  if (/^[-*_=]{3,}$/.test(clean)) return true;
  return /statutory legal disclaimer|important legal disclaimer|legal disclaimer:|attorney-client relationship|consult a licensed advocate|informational and educational awareness only|not constitute formal legal advice|वैधानिक अस्वीकरण|कायदेशीर सल्ला नाही|कानूनी सलाह नहीं|काનૂની સલાહ નથી|আইনি পরামর্শ নয়|சட்ட ஆலோசனை அல்ல|న్యాయ సలహా కాదు|ಕಾನೂನು ಸಲಹೆಯಲ್ಲ|നിയമോപദേശമല്ല|ਕਾਨੂੰਨੀ ਸਲਾਹ ਨਹੀਂ|ଆଇନଗତ ପରାମର୍ଶ ନୁହେଁ|قانونی مشورہ نہیں/i.test(
    clean
  );
}

function stripTrailingDisclaimers(rawLines: string[]): string[] {
  const lines = [...rawLines];
  // Remove trailing blank/divider/disclaimer blocks (may span multiple lines)
  while (lines.length > 0 && isDisclaimerOrDividerLine(lines[lines.length - 1])) {
    lines.pop();
  }
  return lines;
}

type ScriptKey =
  | "latin"
  | "devanagari"
  | "bengali"
  | "gurmukhi"
  | "gujarati"
  | "oriya"
  | "tamil"
  | "telugu"
  | "kannada"
  | "malayalam"
  | "urdu";

interface ScriptFontSpec {
  key: ScriptKey;
  regularFile: string;
  boldFile: string;
  detect: (cp: number) => boolean;
}

const SCRIPT_SPECS: ScriptFontSpec[] = [
  {
    key: "devanagari",
    regularFile: "NotoSerifDevanagari-Regular.ttf",
    boldFile: "NotoSerifDevanagari-Bold.ttf",
    detect: (cp) => cp >= 0x0900 && cp <= 0x097f,
  },
  {
    key: "bengali",
    regularFile: "NotoSerifBengali-Regular.ttf",
    boldFile: "NotoSerifBengali-Bold.ttf",
    detect: (cp) => cp >= 0x0980 && cp <= 0x09ff,
  },
  {
    key: "gurmukhi",
    regularFile: "NotoSerifGurmukhi-Regular.ttf",
    boldFile: "NotoSerifGurmukhi-Bold.ttf",
    detect: (cp) => cp >= 0x0a00 && cp <= 0x0a7f,
  },
  {
    key: "gujarati",
    regularFile: "NotoSerifGujarati-Regular.ttf",
    boldFile: "NotoSerifGujarati-Bold.ttf",
    detect: (cp) => cp >= 0x0a80 && cp <= 0x0aff,
  },
  {
    key: "oriya",
    regularFile: "NotoSerifOriya-Regular.ttf",
    boldFile: "NotoSerifOriya-Bold.ttf",
    detect: (cp) => cp >= 0x0b00 && cp <= 0x0b7f,
  },
  {
    key: "tamil",
    regularFile: "NotoSerifTamil-Regular.ttf",
    boldFile: "NotoSerifTamil-Bold.ttf",
    detect: (cp) => cp >= 0x0b80 && cp <= 0x0bff,
  },
  {
    key: "telugu",
    regularFile: "NotoSerifTelugu-Regular.ttf",
    boldFile: "NotoSerifTelugu-Bold.ttf",
    detect: (cp) => cp >= 0x0c00 && cp <= 0x0c7f,
  },
  {
    key: "kannada",
    regularFile: "NotoSerifKannada-Regular.ttf",
    boldFile: "NotoSerifKannada-Bold.ttf",
    detect: (cp) => cp >= 0x0c80 && cp <= 0x0cff,
  },
  {
    key: "malayalam",
    regularFile: "NotoSerifMalayalam-Regular.ttf",
    boldFile: "NotoSerifMalayalam-Bold.ttf",
    detect: (cp) => cp >= 0x0d00 && cp <= 0x0d7f,
  },
  {
    key: "urdu",
    regularFile: "NotoNaskhArabic-Regular.ttf",
    boldFile: "NotoNaskhArabic-Bold.ttf",
    detect: (cp) =>
      (cp >= 0x0600 && cp <= 0x06ff) ||
      (cp >= 0x0750 && cp <= 0x077f) ||
      (cp >= 0xfb50 && cp <= 0xfdff) ||
      (cp >= 0xfe70 && cp <= 0xfeff),
  },
];

function detectCharScript(ch: string, prevScript: ScriptKey): ScriptKey {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return "latin";
  // Keep joiners with surrounding Indic/Arabic script run so ligatures stay intact
  if (cp === 0x200c || cp === 0x200d) return prevScript;
  for (const spec of SCRIPT_SPECS) {
    if (spec.detect(cp)) return spec.key;
  }
  return "latin";
}

function resolveFontPath(fileName: string): string | null {
  const local = path.join(process.cwd(), "fonts", fileName);
  if (fs.existsSync(local)) return local;
  const sys = path.join("/usr/share/fonts/noto", fileName);
  if (fs.existsSync(sys)) return sys;
  return null;
}

/**
 * Replaces Unicode symbols outside Windows-1252 when rendering in Times New Roman
 * (e.g., INR symbol ₹ -> Rs.) while preserving Indic script codepoints untouched.
 */
function sanitizeLatinRun(text: string): string {
  return text
    .replace(/₹/g, "Rs. ")
    .replace(/[•◦▪►▸]/g, "-")
    .replace(/[—–]/g, " - ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // Guarantee no non-ASCII symbol leaks into Type1 WinAnsi Times-Roman (prevents #ó / broken glyphs)
    .replace(/[^\x20-\x7E\n\r\t]/g, "");
}

interface StyledSegment {
  text: string;
  bold: boolean;
  italic: boolean;
  code: boolean;
  script: ScriptKey;
}

function parseInlineMarkdown(raw: string): StyledSegment[] {
  const cleaned = stripEmoji(raw);
  const segments: StyledSegment[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushWithScriptSplit = (
    text: string,
    bold: boolean,
    italic: boolean,
    code: boolean
  ) => {
    if (!text) return;
    let currentScript: ScriptKey = "latin";
    let buffer = "";
    for (const ch of text) {
      const chScript = detectCharScript(ch, currentScript);
      if (buffer && chScript !== currentScript) {
        segments.push({
          text: currentScript === "latin" ? sanitizeLatinRun(buffer) : buffer,
          bold,
          italic,
          code,
          script: currentScript,
        });
        buffer = ch;
        currentScript = chScript;
      } else {
        if (!buffer) currentScript = chScript;
        buffer += ch;
      }
    }
    if (buffer) {
      segments.push({
        text: currentScript === "latin" ? sanitizeLatinRun(buffer) : buffer,
        bold,
        italic,
        code,
        script: currentScript,
      });
    }
  };

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      pushWithScriptSplit(
        cleaned.slice(lastIndex, match.index),
        false,
        false,
        false
      );
    }
    const tok = match[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      pushWithScriptSplit(tok.slice(2, -2), true, false, false);
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      pushWithScriptSplit(tok.slice(1, -1), false, false, true);
    } else if (tok.startsWith("*") && tok.endsWith("*")) {
      pushWithScriptSplit(tok.slice(1, -1), false, true, false);
    }
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < cleaned.length) {
    pushWithScriptSplit(cleaned.slice(lastIndex), false, false, false);
  }

  return segments;
}

/**
 * Draws the KanoonDesk Scales of Justice emblem inside a dark-navy badge with gold trim,
 * matching the web application navbar logo using identical Lucide Scale SVG geometry.
 */
function drawKanoonDeskLogo(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  size: number
) {
  doc.save();
  // Deep navy rounded badge with subtle gold border matching the KanoonDesk web navbar
  doc
    .roundedRect(x, y, size, size, 7)
    .fillAndStroke("#10203A", BRAND_GOLD);

  const pad = size * 0.2;
  const scale = (size - pad * 2) / 24;
  doc.translate(x + pad, y + pad);
  doc.scale(scale);

  doc
    .strokeColor("#FFFFFF")
    .lineWidth(2.1)
    .lineCap("round")
    .lineJoin("round");

  // Central pillar & pedestal base
  doc.path("M12 3 V21").stroke();
  doc.path("M7 21 H17").stroke();
  // Classical arched balance yoke
  doc.path("M3 7 H5 C7 7 10 6 12 5 C14 6 17 7 19 7 H21").stroke();
  // Left & right hanging scale pans with curved bowls
  doc
    .path("M2 16 L5 8 L8 16 C7.13 16.65 6.08 17 5 17 C3.92 17 2.87 16.65 2 16 Z")
    .stroke();
  doc
    .path("M16 16 L19 8 L22 16 C21.13 16.65 20.08 17 19 17 C17.92 17 16.87 16.65 16 16 Z")
    .stroke();

  // Subtle gold fulcrum accent at beam apex
  doc.circle(12, 5, 1.3).fill(BRAND_GOLD);

  doc.restore();
}

export async function generatePdf(
  content: string,
  title: string,
  docType: "summary" | "notice" | "scenario" | "chat" = "summary",
  language: string = "en"
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // Generous A4 margins: 90pt top clears 64pt branded header; 74pt bottom clears 50pt footer
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 90, bottom: 74, left: 60, right: 60 },
      bufferPages: true,
      info: {
        Title: stripEmoji(title),
        Author: "KanoonDesk",
        Subject: "Citizen Statutory Report & Legal Awareness",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Primary Latin font: Times New Roman family (standard PDF built-ins)
    const TIMES_REG = "Times-Roman";
    const TIMES_BOLD = "Times-Bold";
    const TIMES_ITALIC = "Times-Italic";
    const TIMES_BOLD_ITALIC = "Times-BoldItalic";

    const scriptFontMap: Record<ScriptKey, { reg: string; bold: string }> = {
      latin: { reg: TIMES_REG, bold: TIMES_BOLD },
      devanagari: { reg: TIMES_REG, bold: TIMES_BOLD },
      bengali: { reg: TIMES_REG, bold: TIMES_BOLD },
      gurmukhi: { reg: TIMES_REG, bold: TIMES_BOLD },
      gujarati: { reg: TIMES_REG, bold: TIMES_BOLD },
      oriya: { reg: TIMES_REG, bold: TIMES_BOLD },
      tamil: { reg: TIMES_REG, bold: TIMES_BOLD },
      telugu: { reg: TIMES_REG, bold: TIMES_BOLD },
      kannada: { reg: TIMES_REG, bold: TIMES_BOLD },
      malayalam: { reg: TIMES_REG, bold: TIMES_BOLD },
      urdu: { reg: TIMES_REG, bold: TIMES_BOLD },
    };

    for (const spec of SCRIPT_SPECS) {
      const regPath = resolveFontPath(spec.regularFile);
      const boldPath = resolveFontPath(spec.boldFile);
      const regName = `font-${spec.key}-reg`;
      const boldName = `font-${spec.key}-bold`;
      if (regPath) doc.registerFont(regName, regPath);
      if (boldPath) doc.registerFont(boldName, boldPath);
      scriptFontMap[spec.key] = {
        reg: regPath ? regName : TIMES_REG,
        bold: boldPath ? boldName : regPath ? regName : TIMES_BOLD,
      };
    }

    const pickFont = (
      seg: StyledSegment,
      forceBold = false,
      forceItalic = false
    ) => {
      const isBold = forceBold || seg.bold;
      const isItalic = forceItalic || seg.italic;
      if (seg.script === "latin") {
        if (seg.code) return "Courier";
        if (isBold && isItalic) return TIMES_BOLD_ITALIC;
        if (isBold) return TIMES_BOLD;
        if (isItalic) return TIMES_ITALIC;
        return TIMES_REG;
      }
      const fonts = scriptFontMap[seg.script] ?? scriptFontMap.latin;
      return isBold ? fonts.bold : fonts.reg;
    };

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const usableWidth =
      pageWidth - doc.page.margins.left - doc.page.margins.right;
    const maxBodyY = pageHeight - doc.page.margins.bottom;

    const ensureSpace = (neededPt: number) => {
      const cappedNeeded = Math.min(neededPt, maxBodyY - doc.page.margins.top);
      if (doc.y + cappedNeeded > maxBodyY) {
        doc.addPage();
        doc.y = doc.page.margins.top;
      }
    };

    interface RenderToken {
      text: string;
      font: string;
      width: number;
      lineHeight: number;
      isWhitespace: boolean;
    }

    const splitOversizedWord = (
      word: string,
      font: string,
      fontSize: number,
      maxWidth: number
    ): string[] => {
      doc.font(font).fontSize(fontSize);
      if (doc.widthOfString(word) <= maxWidth) return [word];
      const pieces: string[] = [];
      let buf = "";
      for (const ch of word) {
        const next = buf + ch;
        if (buf && doc.widthOfString(next) > maxWidth) {
          pieces.push(buf);
          buf = ch;
        } else {
          buf = next;
        }
      }
      if (buf) pieces.push(buf);
      return pieces;
    };

    const renderInlineText = (
      text: string,
      opts: {
        fontSize: number;
        color: string;
        align?: "left" | "center" | "right";
        indent?: number;
        forceBold?: boolean;
        forceItalic?: boolean;
        lineGap?: number;
      }
    ) => {
      const segs = parseInlineMarkdown(text);
      if (segs.length === 0) return;

      const x = doc.page.margins.left + (opts.indent ?? 0);
      const w = usableWidth - (opts.indent ?? 0);
      const lineGap = opts.lineGap ?? 5;

      // Tokenize styled runs explicitly by font so centered/mixed Indic+Latin lines NEVER overlap
      const rawTokens: RenderToken[] = [];
      for (const seg of segs) {
        const fontName = pickFont(seg, opts.forceBold, opts.forceItalic);
        doc.font(fontName).fontSize(opts.fontSize);
        const lh = doc.currentLineHeight(true);
        const parts = seg.text.split(/(\s+)/);
        for (const p of parts) {
          if (!p) continue;
          const isWs = /^\s+$/.test(p);
          const subParts = isWs
            ? [p]
            : splitOversizedWord(p, fontName, opts.fontSize, w);
          for (const sp of subParts) {
            rawTokens.push({
              text: sp,
              font: fontName,
              width: doc.widthOfString(sp),
              lineHeight: lh,
              isWhitespace: isWs,
            });
          }
        }
      }

      // Wrap tokens into visual lines
      interface VisualLine {
        tokens: RenderToken[];
        width: number;
        height: number;
      }
      const lines: VisualLine[] = [];
      let currentTokens: RenderToken[] = [];
      let currentWidth = 0;
      let currentHeight = opts.fontSize * 1.2;

      const pushLine = () => {
        // Trim trailing whitespace from line end before measuring alignment width
        while (
          currentTokens.length > 0 &&
          currentTokens[currentTokens.length - 1].isWhitespace
        ) {
          const removed = currentTokens.pop()!;
          currentWidth -= removed.width;
        }
        if (currentTokens.length > 0) {
          lines.push({
            tokens: currentTokens,
            width: Math.max(0, currentWidth),
            height: currentHeight,
          });
        }
        currentTokens = [];
        currentWidth = 0;
        currentHeight = opts.fontSize * 1.2;
      };

      for (const tok of rawTokens) {
        if (currentTokens.length === 0 && tok.isWhitespace) {
          continue; // skip leading whitespace on wrapped line
        }
        if (currentTokens.length > 0 && currentWidth + tok.width > w) {
          pushLine();
          if (tok.isWhitespace) continue;
        }
        currentTokens.push(tok);
        currentWidth += tok.width;
        if (tok.lineHeight > currentHeight) {
          currentHeight = tok.lineHeight;
        }
      }
      pushLine();

      if (lines.length === 0) return;

      // Keep short blocks (e.g. 2-3 lines) together on same page when possible
      const totalEstHeight = lines.reduce((acc, l) => acc + l.height + lineGap, 0);
      if (lines.length <= 4 && totalEstHeight < (maxBodyY - doc.page.margins.top) * 0.4) {
        ensureSpace(totalEstHeight);
      }

      doc.fillColor(opts.color).fontSize(opts.fontSize);

      for (const vline of lines) {
        const advance = vline.height + lineGap;
        ensureSpace(advance);

        let curX = x;
        if (opts.align === "center") {
          curX = x + Math.max(0, (w - vline.width) / 2);
        } else if (opts.align === "right") {
          curX = x + Math.max(0, w - vline.width);
        }

        const lineY = doc.y;
        for (const tok of vline.tokens) {
          doc.font(tok.font).fontSize(opts.fontSize);
          doc.text(tok.text, curX, lineY, { lineBreak: false });
          curX += tok.width;
        }
        doc.y = lineY + advance;
      }
      doc.x = doc.page.margins.left;
    };

    // ── Document Title Block ──
    const cleanTitle = stripEmoji(title) || "KanoonDesk Legal Report";
    renderInlineText(cleanTitle, {
      fontSize: 19,
      color: BRAND_DARK,
      align: "center",
      forceBold: true,
      lineGap: 5,
    });
    doc.y += 4;

    const nowStr = new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
    const langLabel = SUPPORTED_LANGUAGES[language] ?? "English";
    const typeSubtitle =
      docType === "notice"
        ? "Statutory Legal Demand Notice"
        : docType === "summary"
          ? "Plain-Language Document Summary"
          : docType === "scenario"
            ? "Citizen Procedure Roadmap"
            : "Statutory Q&A Consultation";

    renderInlineText(
      `${typeSubtitle}  |  Language: ${langLabel}  |  Generated ${nowStr}`,
      { fontSize: 10, color: MUTED_TEXT, align: "center", lineGap: 4 }
    );
    doc.y += 8;

    doc
      .strokeColor(BRAND_NAVY)
      .lineWidth(1.5)
      .moveTo(doc.page.margins.left, doc.y)
      .lineTo(pageWidth - doc.page.margins.right, doc.y)
      .stroke();
    doc.y += 14;

    // Strip any duplicate trailing raw markdown disclaimer/divider lines so only 1 complete Disclaimer box appears
    const rawLines = stripTrailingDisclaimers(content.split(/\r?\n/));

    // ── Markdown / Document Content Rendering (12pt Times New Roman + generous spacing) ──
    for (const rawLine of rawLines) {
      const stripped = rawLine.trim();
      if (!stripped) {
        doc.y += 7;
        continue;
      }

      // Horizontal Divider
      if (/^-{3,}$/.test(stripped) || /^\*{3,}$/.test(stripped)) {
        ensureSpace(22);
        doc.y += 5;
        doc
          .strokeColor("#CBD5E1")
          .lineWidth(0.75)
          .moveTo(doc.page.margins.left, doc.y)
          .lineTo(pageWidth - doc.page.margins.right, doc.y)
          .stroke();
        doc.y += 11;
        continue;
      }

      // Section Heading
      const headerMatch = stripped.match(/^(#{1,4})\s+(.*)/);
      if (headerMatch) {
        const level = headerMatch[1].length;
        const headingSize = level <= 2 ? 15 : 13;
        ensureSpace(46);
        doc.y += level <= 2 ? 8 : 5;
        renderInlineText(headerMatch[2], {
          fontSize: headingSize,
          color: level <= 2 ? HEADING_BLUE : BRAND_DARK,
          forceBold: true,
          lineGap: 4,
        });
        doc.y += 5;
        continue;
      }

      // Blockquote
      if (stripped.startsWith(">")) {
        const qText = stripped.replace(/^>+\s*/, "");
        if (qText) {
          renderInlineText(qText, {
            fontSize: 11.5,
            color: WARNING_BODY,
            indent: 14,
            forceItalic: true,
            lineGap: 5,
          });
          doc.y += 5;
        }
        continue;
      }

      // Markdown table separator row (| :--- | :--- |)
      if (/^\|[\s:-]+(\|[\s:-]+)+\|?$/.test(stripped)) {
        continue;
      }

      // Markdown table row (| Detail | Description |)
      if (stripped.startsWith("|") && stripped.includes("|")) {
        const cells = stripped
          .split("|")
          .map((c) => c.trim())
          .filter(Boolean);
        if (cells.length >= 2) {
          const c0Lower = cells[0].replace(/\*\*/g, "").toLowerCase();
          const c1Lower = cells[1].replace(/\*\*/g, "").toLowerCase();
          const isGenericHeader =
            (c0Lower === "detail" || c0Lower.includes("detail")) &&
            (c1Lower.includes("document") || c1Lower.includes("says"));
          if (isGenericHeader) {
            continue;
          }
          const cleanKey = cells[0].replace(/\*\*/g, "");
          const valText = cells.slice(1).join(" - ");
          renderInlineText(`**${cleanKey}:**  ${valText}`, {
            fontSize: 12,
            color: BODY_TEXT,
            indent: 10,
            lineGap: 5,
          });
          doc.y += 4;
          continue;
        }
      }

      // Checklist item
      const checkboxMatch = stripped.match(/^-\s*\[(.?)\]\s*(.*)/);
      if (checkboxMatch) {
        const checked = checkboxMatch[1].toLowerCase() === "x";
        const prefix = checked ? "[X]" : "[ ]";
        renderInlineText(`${prefix}  ${checkboxMatch[2]}`, {
          fontSize: 12,
          color: BODY_TEXT,
          indent: 14,
          lineGap: 5,
        });
        doc.y += 4;
        continue;
      }

      // Bullet list item
      const bulletMatch = stripped.match(/^[-*]\s+(.*)/);
      if (bulletMatch) {
        renderInlineText(`-  ${bulletMatch[1]}`, {
          fontSize: 12,
          color: BODY_TEXT,
          indent: 14,
          lineGap: 5,
        });
        doc.y += 4;
        continue;
      }

      // Numbered step item
      const numMatch = stripped.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        renderInlineText(`**${numMatch[1]}.**  ${numMatch[2]}`, {
          fontSize: 12,
          color: BODY_TEXT,
          indent: 14,
          lineGap: 5,
        });
        doc.y += 4;
        continue;
      }

      // Normal paragraph / Legal Notice lines (left-aligned for zero wrap distortion)
      renderInlineText(stripped, {
        fontSize: 12,
        color: BODY_TEXT,
        align: "left",
        lineGap: 5,
      });
      doc.y += 5;
    }

    // ── Single End-of-Document Statutory Legal Disclaimer Box ──
    const warningBodyText =
      "This document has been prepared by KanoonDesk solely for informational and educational awareness based on " +
      "the records or details you supplied. It does NOT constitute formal legal advice, an advocate's legal opinion, " +
      "or representation, and neither the AI nor KanoonDesk creates an attorney-client relationship under the " +
      "Advocates Act, 1961. AI summaries and translations may omit nuances in your original records or state rules. " +
      "Please consult a licensed advocate before relying on this document, serving any notice, or taking any legal action.";

    const boxX = doc.page.margins.left;
    const boxW = usableWidth;
    const boxPadX = 16;
    const boxPadTop = 12;
    const boxPadBottom = 12;
    const innerW = boxW - boxPadX * 2 - 4;

    doc.font(TIMES_REG).fontSize(11);
    const bodyHeight = doc.heightOfString(warningBodyText, {
      width: innerW,
      lineGap: 4.5,
    });
    const totalBoxHeight = boxPadTop + 22 + bodyHeight + boxPadBottom;

    doc.y += 14;
    ensureSpace(totalBoxHeight + 10);

    const boxY = doc.y;
    doc.save();
    // Amber-tinted box with bold border + thick left bar
    doc
      .roundedRect(boxX, boxY, boxW, totalBoxHeight, 6)
      .fillAndStroke(WARNING_BG, WARNING_BORDER);
    doc
      .rect(boxX, boxY, 5, totalBoxHeight)
      .fill(WARNING_BORDER);

    // Warning triangle icon inside heading row
    const iconCx = boxX + boxPadX + 7;
    const iconTop = boxY + boxPadTop + 1;
    doc
      .moveTo(iconCx, iconTop)
      .lineTo(iconCx + 7, iconTop + 12)
      .lineTo(iconCx - 7, iconTop + 12)
      .closePath()
      .fill(WARNING_BORDER);
    doc
      .fillColor("#FFFFFF")
      .font(TIMES_BOLD)
      .fontSize(9)
      .text("!", iconCx - 1.5, iconTop + 2, { lineBreak: false });

    // Single authoritative Disclaimer title
    doc
      .fillColor(WARNING_TITLE)
      .font(TIMES_BOLD)
      .fontSize(12)
      .text(
        "STATUTORY LEGAL DISCLAIMER — CONSULT A LICENSED ADVOCATE",
        boxX + boxPadX + 20,
        boxY + boxPadTop,
        { width: innerW - 20, lineBreak: false }
      );

    // Disclaimer body text in clear 11pt Times New Roman
    doc
      .fillColor(WARNING_BODY)
      .font(TIMES_REG)
      .fontSize(11)
      .text(warningBodyText, boxX + boxPadX + 2, boxY + boxPadTop + 22, {
        width: innerW,
        align: "left",
        lineGap: 4.5,
      });
    doc.restore();

    doc.y = boxY + totalBoxHeight + 8;

    // ── Stamp KanoonDesk Name, Logo & Footer on Every Buffered Page ──
    const range = doc.bufferedPageRange();
    const typeLabels: Record<string, string> = {
      summary: "Document Summary Report",
      notice: "Statutory Demand Notice",
      scenario: "Citizen Procedure Roadmap",
      chat: "Statutory Q&A Consultation",
    };
    const headerDocLabel = typeLabels[docType] ?? "Legal Document";

    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const pw = doc.page.width;
      const ph = doc.page.height;
      const origTop = doc.page.margins.top;
      const origBottom = doc.page.margins.bottom;
      doc.page.margins.top = 0;
      doc.page.margins.bottom = 0;

      doc.save();

      // Top Navy Header Band (60pt + 2.5pt gold accent bar)
      doc.rect(0, 0, pw, 60).fill(BRAND_NAVY);
      doc
        .strokeColor(BRAND_GOLD)
        .lineWidth(2.5)
        .moveTo(0, 61)
        .lineTo(pw, 61)
        .stroke();

      // KanoonDesk Scales of Justice Logo + App Name
      drawKanoonDeskLogo(doc, 36, 13, 34);
      doc
        .fillColor("#FFFFFF")
        .font(TIMES_BOLD)
        .fontSize(17)
        .text("KanoonDesk", 80, 15, { lineBreak: false });
      doc
        .fillColor("#CBD5E1")
        .font(TIMES_REG)
        .fontSize(9.5)
        .text("Indian Statutory Citizen Desk", 80, 35, { lineBreak: false });

      // Right side document type & timestamp
      doc
        .fillColor("#FFFFFF")
        .font(TIMES_BOLD)
        .fontSize(10.5)
        .text(headerDocLabel, pw - 270, 17, {
          width: 234,
          align: "right",
          lineBreak: false,
        });
      doc
        .fillColor("#CBD5E1")
        .font(TIMES_REG)
        .fontSize(9.5)
        .text(nowStr + " IST", pw - 270, 34, {
          width: 234,
          align: "right",
          lineBreak: false,
        });

      // Bottom Footer Band (50pt)
      doc.rect(0, ph - 50, pw, 50).fill("#F1F5F9");
      doc
        .strokeColor("#CBD5E1")
        .lineWidth(0.75)
        .moveTo(36, ph - 50)
        .lineTo(pw - 36, ph - 50)
        .stroke();

      doc
        .fillColor(MUTED_TEXT)
        .font(TIMES_ITALIC)
        .fontSize(9.5)
        .text(
          "KanoonDesk  |  Indian Statutory Citizen Desk",
          36,
          ph - 31,
          { width: pw - 150, lineBreak: false }
        );

      doc
        .fillColor(BRAND_NAVY)
        .font(TIMES_BOLD)
        .fontSize(10)
        .text(`Page ${i + 1} of ${range.count}`, pw - 140, ph - 31, {
          width: 104,
          align: "right",
          lineBreak: false,
        });

      doc.restore();
      doc.page.margins.top = origTop;
      doc.page.margins.bottom = origBottom;
    }

    doc.end();
  });
}
