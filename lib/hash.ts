/**
 * SHA-256 of a text as 64 lowercase hex characters, computed in the browser
 * with Web Crypto. The text is UTF-8 encoded exactly as typed: no trimming and
 * no normalisation, so the same bytes give the same hash as `shasum -a 256`.
 */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
