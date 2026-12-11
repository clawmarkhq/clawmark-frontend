"use client";
import { useState } from "react";
import { Badge, Hash } from "@/components/bits";
import { ConsoleHead, Loading } from "@/components/console";
import { usePaged, useSession } from "@/lib/console";
import { dateTime } from "@/lib/format";
import { withQuery } from "@/lib/query";
import type { AuditEntry, ChainEvent } from "@/lib/types";

const SOURCES = ["", "queue", "registry", "asset:CMUSD", "asset:CMFUND"];
const PAGE = 50;

function LoadMore({ hasMore, loadingMore, onClick, shown }: { hasMore: boolean; loadingMore: boolean; onClick: () => void; shown: number }) {
  return (
    <div className="row between small muted" style={{ marginTop: 10 }}>
      <span>{shown} shown, newest first</span>
      {hasMore ? (
        <button className="btn sm ghost" disabled={loadingMore} onClick={onClick}>{loadingMore ? "Loading…" : "Load older"}</button>
      ) : (
        <span>End of the record</span>
      )}
    </div>
  );
}

export default function ActivityPage() {
  const { can } = useSession();
  const [source, setSource] = useState("");
  const events = usePaged<ChainEvent>(withQuery("/api/events", { source }), PAGE, 10_000);
  const audit = usePaged<AuditEntry>(can("admin") ? "/api/audit" : null, PAGE, 15_000);

  return (
    <>
      <ConsoleHead eyebrow="Record" title="Activity">
        Events read from the chain, including freezes and clawbacks made outside Clawmark, and the console audit log.
      </ConsoleHead>
      <div className="row" style={{ marginBottom: 14 }}>
        {SOURCES.map((s) => <button key={s} className={`btn sm ${source === s ? "" : "ghost"}`} onClick={() => setSource(s)}>{s || "All"}</button>)}
      </div>
      {events.error && <div className="notice fail">{events.error}</div>}
      {!events.rows ? <Loading /> : (
        <>
          <div className="card flush table-wrap" style={{ maxHeight: 560, overflowY: "auto" }}>
            <table className="t">
              <thead><tr><th>Ledger</th><th>Source</th><th>Event</th><th>Time</th><th>Transaction</th></tr></thead>
              <tbody>{events.rows.map((e) => (
                <tr key={e.id}><td className="mono">{e.ledger}</td><td><Badge plain>{e.source}</Badge></td><td className="mono small">{e.name}</td>
                  <td className="nowrap small">{dateTime(e.closed_at)}</td><td><Hash value={e.tx_hash} kind="tx" /></td></tr>))}</tbody>
            </table>
          </div>
          <LoadMore hasMore={events.hasMore} loadingMore={events.loadingMore} onClick={events.loadMore} shown={events.rows.length} />
        </>
      )}
      {can("admin") && (
        <>
          <div className="section-title"><h2>Audit log</h2></div>
          {!audit.rows ? <Loading /> : (
            <>
              <div className="card flush table-wrap" style={{ maxHeight: 460, overflowY: "auto" }}>
                <table className="t">
                  <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Target</th></tr></thead>
                  <tbody>{audit.rows.map((a) => (
                    <tr key={a.id}><td className="nowrap small">{dateTime(a.created_at)}</td><td>{a.user_name ?? "system"}</td>
                      <td className="mono small">{a.action}</td><td className="mono small">{a.target ?? "—"}</td></tr>))}</tbody>
                </table>
              </div>
              <LoadMore hasMore={audit.hasMore} loadingMore={audit.loadingMore} onClick={audit.loadMore} shown={audit.rows.length} />
            </>
          )}
        </>
      )}
    </>
  );
}
