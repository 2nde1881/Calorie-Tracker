// Shared image rules for the photo lookup, used by both the browser
// (src/lib/api-client.ts) and the route handler
// (src/app/api/nutrition/image/route.ts) so the two can't drift apart.

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB

// Gemini accepts these media types for inline image parts. HEIC/HEIF matter
// because that is what an iPhone produces by default.
const EXTENSION_MEDIA_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
};

/**
 * Work out the media type of a picked file.
 *
 * `File.type` is filled in by the OS, not the file's contents, and Windows has
 * no registered MIME mapping for `.heic` — so an iPhone photo commonly arrives
 * with `type: ""`. Checking `type.startsWith("image/")` alone therefore
 * rejected real photos before any request was made. Fall back to the file
 * extension when the browser gives us nothing, and return null only when the
 * file is genuinely not a supported image.
 */
export function resolveImageMediaType(
  fileName: string,
  reportedType: string
): string | null {
  if (reportedType.startsWith("image/")) return reportedType;

  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_MEDIA_TYPES[extension] ?? null;
}

/** Chrome and Firefox cannot decode HEIC/HEIF in an <img>, so the local
 *  preview will silently fail to render even though the upload itself is
 *  fine. Callers use this to explain the blank preview rather than leaving
 *  the user staring at an empty box. */
export function isBrowserPreviewable(mediaType: string): boolean {
  return mediaType !== "image/heic" && mediaType !== "image/heif";
}
