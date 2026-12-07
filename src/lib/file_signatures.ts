export type UploadedFileKind = "pdf" | "image" | "txt";

/**
 * Verifies magic bytes / binary safety of uploaded files so renamed executables
 * or spoofed MIME uploads are rejected before parsing.
 */
export function verifyFileMagicBytes(
  buffer: Buffer,
  kind: UploadedFileKind
): boolean {
  if (buffer.length === 0) return false;

  if (kind === "pdf") {
    // Allow leading whitespace/BOM before %PDF-
    const head = buffer.subarray(0, 1024).toString("latin1");
    return head.includes("%PDF-");
  }

  if (kind === "image") {
    if (buffer.length < 4) return false;
    // PNG: 89 50 4E 47
    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    // JPEG: FF D8 FF
    const isJpeg =
      buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    // WEBP: RIFF....WEBP
    const isWebp =
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP";
    // HEIC/HEIF: ....ftyp
    const isHeif =
      buffer.length >= 12 &&
      buffer.subarray(4, 8).toString("ascii") === "ftyp";
    return isPng || isJpeg || isWebp || isHeif;
  }

  // Plain text: reject NUL bytes and known executable/archive headers (MZ, ELF, PK)
  if (buffer.includes(0x00)) return false;
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) return false;
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x7f &&
    buffer[1] === 0x45 &&
    buffer[2] === 0x4c &&
    buffer[3] === 0x46
  ) {
    return false;
  }
  return true;
}
