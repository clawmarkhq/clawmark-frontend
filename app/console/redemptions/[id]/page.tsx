"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Badge, Hash, StatusBadge } from "@/components/bits";
import { ConsoleHead, Loading, Message } from "@/components/console";
import { useAssets } from "@/lib/assets";
import { useAction, useData, useSession } from "@/lib/console";
import { dateTime, duration, formatAmount, relTime } from "@/lib/format";
import type { Redemption } from "@/lib/types";

type Detail = Redemption & {
  events: { name: string; ledger: number; closed_at: string; tx_hash: string; data: Record<string, unknown> }[];
  cash_ref: { cash_ref: string; cash_ref_hash: string; rail: string; test_reference: boolean; recorded_at: string } | null;
};

const RAILS = ["wire", "ach", "sepa", "faster_payments", "swift", "other"];

export default function RedemptionDetail() {
  const { id } = useParams<{ id: string }>();
  const { call, can } = useSession();
  const assets = useAssets();
  const { data: r, error, reload } = useData<Detail>(`/api/redemptions/${id}`, 10_000);
  const { busy, message, run } = useAction();
  const [reason, setReason] = useState("");
  const [rail, setRail] = useState("wire");
  const [cashRef, setCashRef] = useState("");

  if (error && !r) return <div className="notice fail" style={{ marginTop: 32 }}>{error}</div>;
  if (!r) return <Loading />;

  const asset = assets.byContract(r.asset_contract);
  const decimals = asset?.decimals ?? 7;
  const open = r.status === "Requested" || r.status === "Accepted";
  const operator = can("operator");
  const settleLate = open && new Date(r.settle_deadline).getTime() < Date.now();

  return (
    <>
      <ConsoleHead
        eyebrow={<Link href="/console/redemptions">Redemption queue</Link> as unknown as string}
        title={`Redemption #${r.id}`}
        actions={<StatusBadge status={r.status} />}
      >
        {formatAmount(r.amount, decimals)} {asset?.id ?? ""} requested by <Hash value={r.holder} kind="address" />.
      </ConsoleHead>

      <Message message={message} />

      <div className="grid c2">
        <div className="card">
          <div className="eyebrow">Request</div>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>Asset</dt><dd>{asset?.id ?? <Hash value={r.asset_contract} kind="address" />}</dd>
            <dt>Amount</dt><dd className="mono">{formatAmount(r.amount, decimals)}</dd>
            <dt>Holder</dt><dd><Hash value={r.holder} kind="address" keep={10} /></dd>
            <dt>Payout reference</dt>
            <dd>
              <Hash value={r.payout_ref} keep={10} />
              <div className="small muted">Hash the holder supplied for their payout details. The details themselves are never on chain.</div>
            </dd>
            <dt>Requested</dt><dd>{dateTime(r.requested_at)} · <Hash value={r.request_tx} kind="tx" /></dd>
            <dt>Accept by</dt><dd>{dateTime(r.ack_deadline)} <span className="muted">({relTime(r.ack_deadline)})</span></dd>
            <dt>Settle by</dt>
            <dd style={{ color: settleLate ? "var(--fail)" : undefined }}>
              {dateTime(r.settle_deadline)} <span className="muted">({relTime(r.settle_deadline)})</span>
            </dd>
            {r.accepted_at && (<><dt>Accepted</dt><dd>{dateTime(r.accepted_at)}</dd></>)}
            {r.closed_at && (
              <>
                <dt>Closed</dt>
                <dd>
                  {dateTime(r.closed_at)}
                  <span className="muted"> · {duration((new Date(r.closed_at).getTime() - new Date(r.requested_at).getTime()) / 1000)} after the request</span>
                  {r.breached && <> <Badge tone="fail">missed a deadline</Badge></>}
                </dd>
              </>
            )}
            {r.reason && (<><dt>Reason</dt><dd className="mono">{r.reason}</dd></>)}
          </dl>
        </div>

        <div className="card">
          <div className="eyebrow">Settlement</div>
          {r.cash_ref || r.cash_ref_hash ? (
            <dl className="kv" style={{ marginTop: 12 }}>
              <dt>Rail</dt><dd className="mono">{r.rail}</dd>
              <dt>Cash reference</dt>
              <dd>
                {r.cash_ref ? <span className="mono">{r.cash_ref.cash_ref}</span> : <span className="muted">visible to operators only</span>}
                {r.cash_ref?.test_reference && <> <Badge tone="claw" plain>test reference · no money moved</Badge></>}
              </dd>
              <dt>Hash on chain</dt><dd><Hash value={r.cash_ref_hash} keep={10} /></dd>
              <dt>Settlement tx</dt><dd><Hash value={r.last_tx} kind="tx" keep={10} /></dd>
            </dl>
          ) : (
            <p className="muted small" style={{ marginTop: 12 }}>Not settled yet.</p>
          )}

          {open && !operator && <div className="notice info" style={{ marginTop: 16 }}>Your role can view this request but not act on it.</div>}

          {open && operator && (
            <div className="stack" style={{ marginTop: 16 }}>
              {r.status === "Requested" && (
                <button className="btn" disabled={!!busy} onClick={() => run("accept", async () => {
                  await call("POST", `/api/redemptions/${r.id}/accept`);
                  await reload();
                  return "Accepted. The acknowledgement is on chain.";
                })}>
                  {busy === "accept" ? "Accepting…" : "Accept request"}
                </button>
              )}

              <form onSubmit={(e) => {
                e.preventDefault();
                run("settle", async () => {
                  await call("POST", `/api/redemptions/${r.id}/settle`, { cash_ref: cashRef.trim(), rail });
                  setCashRef("");
                  await reload();
                  return "Settled. The escrow is burned and the reference hash is on chain.";
                });
              }}>
                <div className="eyebrow" style={{ marginBottom: 8 }}>Settle: burn the escrow</div>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="rail">Payout rail</label>
                    <select id="rail" value={rail} onChange={(e) => setRail(e.target.value)}>
                      {RAILS.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="ref">Cash payment reference</label>
                    <input id="ref" value={cashRef} onChange={(e) => setCashRef(e.target.value)} placeholder="Bank reference or transfer id" />
                  </div>
                </div>
                <p className="small muted" style={{ margin: "8px 0 12px" }}>
                  Only the SHA-256 of the reference goes on chain. The plain text stays in the backend, visible to operators.
                  On testnet no payment happens: enter a test reference such as <code>TESTNET-NO-FUNDS-MOVED</code>.
                </p>
                <button className="btn claw" disabled={!!busy || cashRef.trim().length < 4}>
                  {busy === "settle" ? "Settling…" : "Settle and burn"}
                </button>
              </form>

              <form onSubmit={(e) => {
                e.preventDefault();
                run("reject", async () => {
                  await call("POST", `/api/redemptions/${r.id}/reject`, { reason: reason.trim() });
                  setReason("");
                  await reload();
                  return "Rejected. The escrow was returned to the holder.";
                });
              }}>
                <div className="eyebrow" style={{ marginBottom: 8 }}>Reject: return the escrow</div>
                <div className="row">
                  <div className="field" style={{ flex: 1 }}>
                    <input
                      aria-label="Reason code"
                      value={reason}
                      onChange={(e) => setReason(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))}
                      placeholder="reason_code (a-z, 0-9, _)"
                      maxLength={32}
                    />
                  </div>
                  <button className="btn danger" disabled={!!busy || !reason}>{busy === "reject" ? "Rejecting…" : "Reject"}</button>
                </div>
              </form>
            </div>
          )}

          {operator && (
            <button className="btn sm ghost" style={{ marginTop: 16 }} disabled={!!busy} onClick={() => run("sync", async () => {
              await call("POST", `/api/redemptions/${r.id}/sync`);
              await reload();
              return "Re-read from the chain.";
            })}>
              {busy === "sync" ? "Reading…" : "Re-read from chain"}
            </button>
          )}
        </div>
      </div>

      <div className="section-title"><h2>Contract events</h2></div>
      <div className="card">
        {r.events.length === 0 ? (
          <p className="muted">No events indexed yet.</p>
        ) : (
          <ol className="timeline">
            {r.events.map((e) => (
              <li key={`${e.tx_hash}-${e.name}`}>
                <div className="row" style={{ gap: 10 }}>
                  <strong className="mono" style={{ fontSize: 13 }}>{e.name}</strong>
                  <span className="small muted">{dateTime(e.closed_at)} · ledger {e.ledger}</span>
                  <Hash value={e.tx_hash} kind="tx" />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
