"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Hash, StatusBadge } from "@/components/bits";
import { ConsoleHead, Loading } from "@/components/console";
import { useAssets } from "@/lib/assets";
import { useData } from "@/lib/console";
import { dateTime, formatAmount, relTime } from "@/lib/format";
import type { Redemption } from "@/lib/types";

const FILTERS = [
  { key: "open", label: "Open", query: "status=Requested,Accepted" },
  { key: "closed", label: "Closed", query: "status=Settled,Rejected,Cancelled,Reclaimed,Seized" },
  { key: "all", label: "All", query: "" },
];

export default function RedemptionsPage() {
  const [filter, setFilter] = useState("open");
  const [asset, setAsset] = useState("");
  const assets = useAssets();
  const params = [FILTERS.find((f) => f.key === filter)!.query, asset && `asset=${encodeURIComponent(asset)}`].filter(Boolean).join("&");
  const { data, error } = useData<Redemption[]>(`/api/redemptions${params ? `?${params}` : ""}`, 10_000);

  return (
    <>
      <ConsoleHead eyebrow="Operations" title="Redemption queue">
        Requests come from holders on chain. Accept within the acknowledgement window, pay off chain, then settle to
        burn the escrow and record the payment reference&apos;s hash.
      </ConsoleHead>

      <div className="row" style={{ marginBottom: 14 }}>
        {FILTERS.map((f) => (
          <button key={f.key} className={`btn sm ${filter === f.key ? "" : "ghost"}`} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
        <span className="spacer" />
        <label className="row small" style={{ gap: 8 }}>
          Asset
          <select value={asset} onChange={(e) => setAsset(e.target.value)} style={{ width: "auto" }}>
            <option value="">All assets</option>
            {assets.list.map((a) => <option key={a.id} value={a.id}>{a.id}</option>)}
          </select>
        </label>
      </div>

      {error && <div className="notice fail">{error}</div>}
      {!data ? (
        <Loading />
      ) : data.length === 0 ? (
        <div className="card empty">No {filter === "all" ? "" : filter} redemptions{asset ? ` for ${asset}` : ""}.</div>
      ) : (
        <div className="card flush table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>#</th><th>Asset</th><th>Holder</th><th className="num">Amount</th><th>Status</th>
                <th>Requested</th><th>Accept by</th><th>Settle by</th><th></th>
              </tr>
            </thead>
            <tbody>
              {data.map((r) => {
                const a = assets.byContract(r.asset_contract);
                const open = r.status === "Requested" || r.status === "Accepted";
                const lateSettle = open && new Date(r.settle_deadline).getTime() < Date.now();
                const lateAck = r.status === "Requested" && new Date(r.ack_deadline).getTime() < Date.now();
                return (
                  <tr key={r.id} className={lateSettle ? "hl" : ""}>
                    <td className="mono">{r.id}</td>
                    <td>{a?.id ?? <Hash value={r.asset_contract} />}</td>
                    <td><Hash value={r.holder} kind="address" /></td>
                    <td className="num mono">{formatAmount(r.amount, a?.decimals ?? 7)}</td>
                    <td>
                      <StatusBadge status={r.status} /> {r.breached && <Badge tone="fail" plain>late</Badge>}
                    </td>
                    <td className="nowrap small">{dateTime(r.requested_at)}</td>
                    <td className="nowrap small">
                      {r.status === "Requested" ? (
                        <span style={{ color: lateAck ? "var(--fail)" : undefined }}>{relTime(r.ack_deadline)}</span>
                      ) : r.accepted_at ? (
                        <span className="muted">accepted</span>
                      ) : "—"}
                    </td>
                    <td className="nowrap small">
                      {open ? <span style={{ color: lateSettle ? "var(--fail)" : undefined }}>{relTime(r.settle_deadline)}</span> : "—"}
                    </td>
                    <td className="right"><Link className="btn sm ghost" href={`/console/redemptions/${r.id}`}>{open ? "Work on it" : "View"}</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
