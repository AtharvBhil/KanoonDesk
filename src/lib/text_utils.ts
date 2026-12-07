/**
 * Shared text normalization helpers for KanoonDesk
 * Used across PDF export, speech synthesis, and markdown heading extraction.
 */

const DECORATIVE_SYMBOLS_REGEX =
  /[•▪►▸★☆📌📋🛡️⏳🚨⚖️📜📄⚠️💡✅🔗🌐🏛️🪜📁⏱️📚🔍📝📥🏠🛍️💳👤👋🇮🇳⚡🟢🟡🔴🔄🚀❓🚓🤖✨]/g;

/**
 * Strips emojis, pictographs, variation selectors, and decorative bullet symbols.
 */
export function stripDecorativeEmoji(
  text: string,
  bulletReplacement: string = ""
): string {
  return text
    .replaceAll("•", bulletReplacement || "")
    .replace(
      /\p{Extended_Pictographic}(?:[\uFE0E\uFE0F\u20E3]|\u200D\p{Extended_Pictographic})*/gu,
      ""
    )
    .replace(/\p{Emoji_Presentation}/gu, "")
    .replace(/[\u2300-\u27BF\uFE00-\uFE0F\u20E3]/g, "")
    .replace(/[\u{10000}-\u{10FFFF}]/gu, "")
    .replace(DECORATIVE_SYMBOLS_REGEX, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Masks any embedded Google API keys (e.g. AIza...) before surfacing errors to clients.
 */
export function redactSecrets(message: string): string {
  return message.replace(/AIza[A-Za-z0-9_-]{10,}/g, "AIza***REDACTED***");
}
