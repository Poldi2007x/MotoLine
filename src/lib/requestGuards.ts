// Generous ceiling for these endpoints' JSON bodies (a full cart + shipping
// address is well under 5 KB even at max item counts) - this just rejects
// obviously-oversized payloads before they're parsed into memory.
const MAX_BODY_BYTES = 20_000;

export function isBodyTooLarge(request: Request, maxBytes = MAX_BODY_BYTES): boolean {
  const contentLength = request.headers.get("content-length");
  if (!contentLength) return false;
  const bytes = Number(contentLength);
  return Number.isFinite(bytes) && bytes > maxBytes;
}
