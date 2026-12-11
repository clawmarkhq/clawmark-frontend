/**
 * Adds query parameters to an API path. Empty values are left out, values are
 * percent-encoded (commas are kept, as in `status=Requested,Accepted`), and a
 * path that already has a `?` gets `&` instead.
 */
export function withQuery(path: string, params: Record<string, string | number | null | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value)).replaceAll("%2C", ",")}`);
  }
  if (parts.length === 0) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${parts.join("&")}`;
}
