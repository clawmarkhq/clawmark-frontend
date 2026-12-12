import { NETWORK } from "./config";

/** Base units (strings from the API) to a readable token amount. */
export function formatAmount(base: string | number | bigint | null | undefined, decimals = 7): string {
  if (base === null || base === undefined || base === "") return "—";
  let v = BigInt(base);
  const negative = v < 0n;
  if (negative) v = -v;
  const unit = 10n ** BigInt(decimals);
  const whole = (v / unit).toLocaleString("en-US");
  const frac = (v % unit).toString().padStart(decimals, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${frac ? "." + frac : ""}`;
}

/**
 * A typed token amount ("12.5") to base units ("125000000"): the reverse of
 * `formatAmount`. Returns null unless the text is a plain non-negative number
 * with at most `decimals` fractional digits, so a value with more precision
 * than the token has is refused, never rounded.
 */
export function toBaseUnits(text: string, decimals = 7): string | null {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text.trim());
  if (!m) return null;
  const [, whole, frac = ""] = m;
  if (frac.length > decimals) return null;
  return (BigInt(whole) * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, "0") || "0")).toString();
}

/** Basis points to a percentage: 10 -> "0.10%". */
export function bpsToPercent(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

/** True for a well-formed http(s) URL, such as a webhook endpoint. */
export function isHttpUrl(text: string): boolean {
  const t = text.trim();
  // The URL parser also accepts "http:/host" and "http:host"; a typo like that
  // should not pass for an endpoint, so require the two slashes.
  if (!/^https?:\/\//i.test(t)) return false;
  try {
    const u = new URL(t);
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname !== "";
  } catch {
    return false;
  }
}

/** Seconds to a short duration: 45s, 3m 38s, 4h, 1d 2h. */
export function duration(secs: number | string | null | undefined): string {
  if (secs === null || secs === undefined || secs === "") return "—";
  const s = Math.round(Number(secs));
  if (!Number.isFinite(s)) return "—";
  if (s < 60) return `${s}s`;
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return r ? `${m}m ${r}s` : `${m}m`;
  }
  if (s < 86400) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return m ? `${h}h ${m}m` : `${h}h`;
  }
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  return h ? `${d}d ${h}h` : `${d}d`;
}

/** "5 min ago" / "in 3 h", relative to now. */
export function relTime(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "—";
  const diff = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(diff);
  const text = abs < 60 ? `${abs}s` : abs < 3600 ? `${Math.floor(abs / 60)} min` : abs < 86400 ? `${Math.floor(abs / 3600)} h` : `${Math.floor(abs / 86400)} d`;
  return diff < 0 ? `${text} ago` : `in ${text}`;
}

/** "6 Dec 2026, 04:18 UTC". */
export function dateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`;
}

export function percent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return "—";
  return `${Math.round(rate * 1000) / 10}%`;
}

export function short(value: string | null | undefined, keep = 6): string {
  if (!value) return "—";
  return value.length <= keep * 2 + 1 ? value : `${value.slice(0, keep)}…${value.slice(-keep)}`;
}

const EXPLORER = `https://stellar.expert/explorer/${NETWORK === "mainnet" ? "public" : NETWORK}`;

export function explorerUrl(kind: "tx" | "account" | "contract" | "ledger", id: string): string {
  return `${EXPLORER}/${kind}/${id}`;
}

/** G... is an account, C... a contract. */
export function addressUrl(address: string): string {
  return explorerUrl(address.startsWith("C") ? "contract" : "account", address);
}
