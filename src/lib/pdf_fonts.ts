import fs from "fs";
import path from "path";
import { stripDecorativeEmoji } from "./text_utils";

export type ScriptKey =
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

export interface ScriptFontSpec {
  key: ScriptKey;
  regularFile: string;
  boldFile: string;
  detect: (cp: number) => boolean;
}

export interface StyledSegment {
  text: string;
  bold: boolean;
  italic: boolean;
  code: boolean;
  script: ScriptKey;
}

export const SCRIPT_SPECS: ScriptFontSpec[] = [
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

const FONT_PATH_CACHE = new Map<string, string | null>();

export function stripEmoji(text: string): string {
  return stripDecorativeEmoji(text, "-");
}

export function detectCharScript(ch: string, prevScript: ScriptKey): ScriptKey {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return "latin";
  // Keep joiners with surrounding Indic/Arabic script run so ligatures stay intact
  if (cp === 0x200c || cp === 0x200d) return prevScript;
  for (const spec of SCRIPT_SPECS) {
    if (spec.detect(cp)) return spec.key;
  }
  return "latin";
}

export function resolveFontPath(fileName: string): string | null {
  if (FONT_PATH_CACHE.has(fileName)) {
    return FONT_PATH_CACHE.get(fileName) ?? null;
  }
  const local = path.join(process.cwd(), "fonts", fileName);
  let resolved: string | null = null;
  if (fs.existsSync(local)) {
    resolved = local;
  } else {
    const sys = path.join("/usr/share/fonts/noto", fileName);
    if (fs.existsSync(sys)) resolved = sys;
  }
  FONT_PATH_CACHE.set(fileName, resolved);
  return resolved;
}

/**
 * Replaces Unicode symbols outside Windows-1252 when rendering in Times New Roman
 * (e.g., INR symbol ₹ -> Rs.) while preserving Indic script codepoints untouched.
 */
export function sanitizeLatinRun(text: string): string {
  return text
    .replace(/₹/g, "Rs. ")
    .replace(/[•◦▪►▸]/g, "-")
    .replace(/[—–]/g, " - ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // Guarantee no non-ASCII symbol leaks into Type1 WinAnsi Times-Roman
    .replace(/[^\x20-\x7E\n\r\t]/g, "");
}

export function parseInlineMarkdown(raw: string): StyledSegment[] {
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
