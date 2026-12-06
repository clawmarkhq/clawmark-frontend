"use client";
import { useState } from "react";
import { Badge, Hash } from "@/components/bits";
import { ConsoleHead, Loading } from "@/components/console";
import { useData, useSession } from "@/lib/console";
import { dateTime } from "@/lib/format";
import type { AuditEntry, ChainEvent } from "@/lib/types";

const SOURCES = ["", "queue", "registry", "asset:CMUSD", "asset:CMFUND"];

export default function ActivityPage() {
  const { can } = useSession();
  const [source, setSource] = useState("");
  const events = useData<ChainEvent[]>(`/api/events${source ? `?source=${encodeURIComponent(source)}` : ""}`, 10_000);
  const audit = useData<AuditEntry[]>(can("admin") ? "/api/audit" : null, 15_000);

  return (
    <>
      <ConsoleHead eyebrow="Record" title="Activity">
        Events read from the chain, including freezes and clawbacks made outside Clawmark, and the console audit log.
      </ConsoleHead>
      <div className="row" style={{ marginBottom: 14 }}>
        {SOURCES.map((s) => <button key={s} className={`btn sm ${source === s ? "" : "ghost"}`} onClick={() => setSource(s)}>{s || "All"}</button>)}
      </div>
      {!events.data ? <Loading /> : (
        <div className="card flush table-wrap" style={{ maxHeight: 560, overflowY: "auto" }}>
          <table className="t">
            <thead><tr><th>Ledger</th><th>Source</th><th>Event</th><th>Time</th><th>Transaction</th></tr></thead>
            <tbody>{events.data.map((e) => (
              <tr key={e.id}><td className="mono">{e.ledger}</td><td><Badge plain>{e.source}</Badge></td><td className="mono small">{e.name}</td>
                <td className="nowrap small">{dateTime(e.closed_at)}</td><td><Hash value={e.tx_hash} kind="tx" /></td></tr>))}</tbody>
          </table>
        </div>
      )}
      {can("admin") && (
        <>
          <div className="section-title"><h2>Audit log</h2></div>
          {!audit.data ? <Loading /> : (
            <div className="card flush table-wrap" style={{ maxHeight: 460, overflowY: "auto" }}>
              <table className="t">
                <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Target</th></tr></thead>
                <tbody>{audit.data.map((a) => (
                  <tr key={a.id}><td className="nowrap small">{dateTime(a.created_at)}</td><td>{a.user_name ?? "system"}</td>
                    <td className="mono small">{a.action}</td><td className="mono small">{a.target ?? "—"}</td></tr>))}</tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
