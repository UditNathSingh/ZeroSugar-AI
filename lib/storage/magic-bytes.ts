export type AllowedMimeType =
  | "application/pdf"
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export interface MagicByteCheckResult {
  valid: boolean;
  mimeType?: AllowedMimeType;
  extension?: "pdf" | "png" | "jpg" | "webp";
  reason?: string;
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates actual file magic bytes instead of trusting filename extensions or client Content-Type.
 * Explicitly rejects SVGs (can carry embedded XSS/JavaScript).
 */
export function validateMagicBytes(bytes: Uint8Array): MagicByteCheckResult {
  if (bytes.length < 12) {
    return { valid: false, reason: "File is empty or too small." };
  }

  // Reject SVG text signatures explicitly
  const headText = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.slice(0, 64))
    .trimStart()
    .toLowerCase();
  if (headText.startsWith("<svg") || headText.includes("<svg")) {
    return { valid: false, reason: "SVG uploads are not allowed (XSS risk)." };
  }

  // PDF: %PDF-
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { valid: true, mimeType: "application/pdf", extension: "pdf" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { valid: true, mimeType: "image/png", extension: "png" };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { valid: true, mimeType: "image/jpeg", extension: "jpg" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { valid: true, mimeType: "image/webp", extension: "webp" };
  }

  return {
    valid: false,
    reason: "Unsupported file type. Allowed: PDF, PNG, JPEG, WebP.",
  };
}
