import type { ReactNode } from "react";
import { addressUrl, explorerUrl, short } from "@/lib/format";
import { CopyButton } from "./CopyButton";

/**
 * A shortened hash or address that links to the block explorer. With `copy`,
 * a button next to it copies the full value.
 */
export function Hash({
  value,
  kind,
  keep = 6,
  copy,
}: {
  value: string | null | undefined;
  kind?: "tx" | "address" | "none";
  keep?: number;
  copy?: boolean;
}) {
  if (!value) return <span className="muted">—</span>;
  const href = kind === "tx" ? explorerUrl("tx", value) : kind === "address" ? addressUrl(value) : null;
  const text = href ? (
    <a className="hash" href={href} title={value} target="_blank" rel="noreferrer">
      {short(value, keep)}
    </a>
  ) : (
    <span className="hash" title={value}>{short(value, keep)}</span>
  );
  if (!copy) return text;
  return (
    <span className="row" style={{ gap: 8, display: "inline-flex" }}>
      {text}
      <CopyButton value={value} label={kind === "tx" ? "transaction hash" : kind === "address" ? "address" : "hash"} />
    </span>
  );
}

type Tone = "pass" | "fail" | "warn" | "info" | "claw" | "neutral";

export function Badge({ tone = "neutral", children, plain }: { tone?: Tone; children: ReactNode; plain?: boolean }) {
  return <span className={`badge ${tone === "neutral" ? "" : tone} ${plain ? "plain" : ""}`}>{children}</span>;
}

const STATUS_TONE: Record<string, Tone> = {
  passed: "pass", executed: "pass", Settled: "pass", delivered: "pass",
  failed: "fail", error: "fail", Rejected: "fail", Seized: "fail", critical: "fail", rejected: "fail",
  running: "info", executing: "info", Accepted: "info", pending: "warn", Requested: "warn", warning: "warn",
  Cancelled: "neutral", Reclaimed: "neutral", info: "info",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{status}</Badge>;
}

export function SimulatedLabel() {
  return <Badge tone="claw" plain>simulated</Badge>;
}

export function ErrorNotice({ error }: { error: string }) {
  return <div className="notice fail">{error}</div>;
}
