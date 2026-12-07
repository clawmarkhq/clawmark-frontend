"use client";
/**
 * Console session: the user's bearer token lives in localStorage on this
 * device only. Every request goes straight from the browser to the backend.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { BROWSER_API_URL } from "./config";
import type { Me, UserRole } from "./types";

const TOKEN_KEY = "clawmark.console.token";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function request<T>(token: string | null, method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(`${BROWSER_API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, `Backend unreachable at ${BROWSER_API_URL}`);
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const issues = Array.isArray(data?.issues) ? `: ${data.issues.map((i: { message: string }) => i.message).join("; ")}` : "";
    const detail = typeof data?.detail === "string" ? `\n${data.detail}` : "";
    throw new ApiError(res.status, (data?.error ?? `${res.status} ${res.statusText}`) + issues + detail);
  }
  return data as T;
}

export const loadToken = () => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY));
export const saveToken = (t: string) => window.localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => window.localStorage.removeItem(TOKEN_KEY);

interface Session {
  me: Me;
  token: string;
  call: <T>(method: string, path: string, body?: unknown) => Promise<T>;
  can: (...roles: UserRole[]) => boolean;
  signOut: () => void;
}

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error("useSession outside the console");
  return s;
}

/** True if the user holds one of `roles` (admin holds them all). */
export function hasRole(me: Me, ...roles: UserRole[]): boolean {
  return me.user.roles.includes("admin") || me.user.roles.some((r) => roles.includes(r));
}

/** GETs `path`, optionally re-fetching every `intervalMs`. */
export function useData<T>(path: string | null, intervalMs?: number) {
  const { call } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const pathRef = useRef(path);
  pathRef.current = path;

  const reload = useCallback(async () => {
    if (!pathRef.current) return;
    try {
      const d = await call<T>("GET", pathRef.current);
      setData(d);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    setLoading(true);
    reload();
    if (!intervalMs) return;
    const t = setInterval(reload, intervalMs);
    return () => clearInterval(t);
  }, [path, intervalMs, reload]);

  return { data, error, loading, reload };
}

/**
 * A newest-first list the backend pages with `?before=<id>&limit=`. The
 * first page refreshes on `intervalMs`; older pages are added by `loadMore`
 * and dropped when `path` changes (for example a new filter).
 */
export function usePaged<T extends { id: string | number }>(path: string | null, pageSize: number, intervalMs?: number) {
  const { call } = useSession();
  const sep = path?.includes("?") ? "&" : "?";
  const first = useData<T[]>(path ? `${path}${sep}limit=${pageSize}` : null, intervalMs);
  const [older, setOlder] = useState<T[]>([]);
  const [done, setDone] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    setOlder([]);
    setDone(false);
  }, [path]);

  const rows = first.data ? [...first.data, ...older.filter((o) => !first.data!.some((f) => f.id === o.id))] : null;
  const hasMore = !done && (first.data?.length ?? 0) >= pageSize;

  const loadMore = useCallback(async () => {
    if (!path || !rows?.length) return;
    setLoadingMore(true);
    try {
      const last = rows[rows.length - 1].id;
      const next = await call<T[]>("GET", `${path}${sep}limit=${pageSize}&before=${encodeURIComponent(String(last))}`);
      setOlder((o) => [...o, ...next]);
      if (next.length < pageSize) setDone(true);
    } finally {
      setLoadingMore(false);
    }
  }, [call, path, rows, sep, pageSize]);

  return { rows, error: first.error, hasMore, loadMore, loadingMore };
}

/** Runs an action, tracking busy state and the error or result message. */
export function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "pass" | "fail"; text: string } | null>(null);
  const run = useCallback(async (key: string, fn: () => Promise<string | void>) => {
    setBusy(key);
    setMessage(null);
    try {
      const text = await fn();
      if (text) setMessage({ tone: "pass", text });
    } catch (err) {
      setMessage({ tone: "fail", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }, []);
  return { busy, message, setMessage, run };
}
