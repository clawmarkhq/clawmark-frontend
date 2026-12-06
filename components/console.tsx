"use client";
import type { ReactNode } from "react";

export function ConsoleHead({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="console-head row between" style={{ alignItems: "flex-end" }}>
      <div>
        {eyebrow && <div className="eyebrow claw">{eyebrow}</div>}
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </header>
  );
}

export function Message({ message }: { message: { tone: "pass" | "fail"; text: string } | null }) {
  if (!message) return null;
  return (
    <div className={`notice ${message.tone}`} style={{ margin: "12px 0", whiteSpace: "pre-wrap" }}>
      {message.text}
    </div>
  );
}

export function Loading({ what = "Loading" }: { what?: string }) {
  return <div className="card empty">{what}…</div>;
}
