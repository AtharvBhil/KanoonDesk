/**
 * Speech Cleaning & Chunking Utilities for KanoonDesk Read Aloud
 * Converts Markdown summaries (including tables, headings, checklists, citations)
 * into clean, natural spoken sentences and chunks them for fast, reliable TTS playback.
 */

function stripDecorativeSymbols(input: string): string {
  return (
    input
      // Remove non-BMP emojis / pictographs
      .replace(/[\u{10000}-\u{10FFFF}]/gu, "")
      // Remove common BMP dingbats/variation selectors
      .replace(/[\u2600-\u27BF\uFE00-\uFE0F]/g, "")
      .replace(/[•▪►▸★☆📌📋🛡️⏳🚨⚖️📜📄⚠️💡✅🔗🌐🏛️🪜📁⏱️📚🔍📝📥🏠🛍️💳👤👋🇮🇳⚡🟢🟡🔴🔄🚀❓🚓🤖✨]/g, "")
  );
}

/**
 * Converts Markdown legal output into clean plain sentences suitable for voice narration.
 */
export function prepareTextForSpeech(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const spokenLines: string[] = [];

  for (const raw of lines) {
    let line = stripDecorativeSymbols(raw).trim();
    if (!line) {
      if (spokenLines.length > 0 && spokenLines[spokenLines.length - 1] !== "") {
        spokenLines.push("");
      }
      continue;
    }

    // Skip horizontal dividers and markdown table separator rows
    if (/^[-*_]{3,}$/.test(line)) continue;
    if (/^\|[\s:-]+(\|[\s:-]+)+\|?$/.test(line)) continue;

    // Convert markdown table rows "| Label | Value |" into "Label: Value."
    if (line.startsWith("|") && line.includes("|")) {
      const cells = line
        .split("|")
        .map((c) => c.trim().replace(/\*\*/g, "").replace(/`/g, ""))
        .filter(Boolean);
      if (cells.length >= 2) {
        const c0 = cells[0].toLowerCase();
        // Skip generic column header row
        if (
          (c0 === "detail" || c0 === "details" || c0 === "tapshil" || c0.includes("detail")) &&
          cells[1].toLowerCase().includes("document")
        ) {
          continue;
        }
        const sentence = `${cells[0]}: ${cells.slice(1).join(", ")}`;
        spokenLines.push(ensureTerminalPunctuation(sentence));
        continue;
      }
    }

    // Headings -> spoken pause after title
    const headingMatch = line.match(/^#{1,6}\s+(.*)$/);
    if (headingMatch) {
      const cleanHeading = stripInlineFormatting(headingMatch[1]);
      if (cleanHeading) {
        spokenLines.push(ensureTerminalPunctuation(cleanHeading));
      }
      continue;
    }

    // Blockquotes
    if (line.startsWith(">")) {
      line = line.replace(/^>+\s*/, "");
    }

    // Checkboxes & bullets
    line = line.replace(/^-\s*\[[xX ]?\]\s*/, "");
    line = line.replace(/^[-*]\s+/, "");

    const clean = stripInlineFormatting(line);
    if (clean) {
      spokenLines.push(ensureTerminalPunctuation(clean));
    }
  }

  return spokenLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripInlineFormatting(text: string): string {
  return (
    text
      // Markdown links [label](url) -> label
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
      // Bare https:// prefix cleanup so TTS reads domains naturally
      .replace(/https?:\/\/(www\.)?/g, "")
      // Bold / italic / code markers
      .replace(/\*\*\*([^*]+)\*\*\*/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\s{2,}/g, " ")
      .trim()
  );
}

function ensureTerminalPunctuation(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (/[.!?।۔:]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

/**
 * Splits clean spoken text into natural ~700 character chunks at paragraph/sentence boundaries
 * so the first audio part starts playing within ~3-4 seconds and stays well under timeouts.
 */
export function splitTextIntoSpeechChunks(
  cleanText: string,
  maxChars: number = 700
): string[] {
  const paragraphs = cleanText
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  const pushSentenceUnits = (text: string) => {
    // Split on English/Indic/Urdu sentence endings
    const sentences = text
      .split(/(?<=[.!?।۔])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      if (sentence.length > maxChars) {
        // Long sentence safeguard: split on commas/semicolons/spaces
        const words = sentence.split(/\s+/);
        let slice = "";
        for (const w of words) {
          if (slice && slice.length + 1 + w.length > maxChars) {
            chunks.push(slice.trim());
            slice = w;
          } else {
            slice = slice ? `${slice} ${w}` : w;
          }
        }
        if (slice) {
          if (current && current.length + 1 + slice.length <= maxChars) {
            current = `${current} ${slice}`;
          } else {
            if (current) chunks.push(current.trim());
            current = slice;
          }
        }
        continue;
      }

      if (current && current.length + 1 + sentence.length > maxChars) {
        chunks.push(current.trim());
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }
  };

  for (const para of paragraphs) {
    if (current && current.length + 2 + para.length <= maxChars) {
      current = `${current}\n${para}`;
    } else if (para.length <= maxChars) {
      if (current) chunks.push(current.trim());
      current = para;
    } else {
      pushSentenceUnits(para);
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}
