import "server-only";
import { SERVER_API_URL } from "./config";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** GET from the backend at request time. Never throws: pages show the error. */
export async function apiGet<T>(path: string): Promise<Result<T>> {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, { cache: "no-store" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { ok: false, error: body.error ?? `${res.status} ${res.statusText}` };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch (err) {
    return { ok: false, error: `Backend unreachable at ${SERVER_API_URL} (${(err as Error).message})` };
  }
}
