"use client";
import Link from "next/link";
import { useState } from "react";
import { Hash, StatusBadge } from "@/components/bits";
import { ConsoleHead, Loading, Message } from "@/components/console";
import { useAssets } from "@/lib/assets";
import { useAction, useData, useSession } from "@/lib/console";
import { dateTime, duration, formatAmount } from "@/lib/format";
import type { ControlTestSummary } from "@/lib/types";

export default function ControlsPage() {
  const { call, can } = useSession();
  const assets = useAssets();
  const { data, error, reload } = useData<ControlTestSummary[]>("/api/control-tests", 5_000);
  const { busy, message, run } = useAction();
  const [asset, setAsset] = useState("");
  const [amount, setAmount] = useState("1");
  const chosen = asset || assets.list[0]?.id || "";

  return (
    <>
      <ConsoleHead eyebrow="Controls" title="Control tests">
        Each run sends real testnet transactions: freeze, blocked transfers, unfreeze, then an atomic registry run. A
        signed evidence pack is written and its hash anchored on chain. A run takes about 30 seconds.
      </ConsoleHead>
      {can("operator") && (
        <form className="card" style={{ marginBottom: 24 }} onSubmit={(e) => {
          e.preventDefault();
          run("start", async () => {
            const r = await call<{ id: number; already_running?: boolean }>("POST", "/api/control-tests", { asset: chosen, amount });
            await reload();
            return r.already_running ? `A ${chosen} test is already running (#${r.id}).` : `Started test #${r.id}.`;
          });
        }}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="asset">Asset</label>
              <select id="asset" value={chosen} onChange={(e) => setAsset(e.target.value)}>
                {assets.list.map((a) => <option key={a.id}>{a.id}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="amt">Test amount (whole tokens)</label>
              <input id="amt" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div><button className="btn claw" disabled={!!busy || !chosen || !/^\d+(\.\d{1,7})?$/.test(amount)}>{busy ? "Starting…" : "Run control test"}</button></div>
          </div>
        </form>
      )}
      <Message message={message} />
      {error && <div className="notice fail">{error}</div>}
      {!data ? <Loading /> : data.length === 0 ? <div className="card empty">No control tests yet.</div> : (
        <div className="card flush table-wrap">
          <table className="t">
            <thead><tr><th>Test</th><th>Asset</th><th>Status</th><th>Started</th><th className="num">Took</th><th className="num">Amount</th><th>Registry run</th><th>Evidence</th><th>Anchored</th></tr></thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id}>
                  <td className="mono">#{t.id}</td>
                  <td>{t.asset_id}</td>
                  <td><StatusBadge status={t.status} />{t.error && <div className="small" style={{ color: "var(--fail)", maxWidth: 260 }}>{t.error}</div>}</td>
                  <td className="nowrap small">{dateTime(t.started_at)}</td>
                  <td className="num mono">{t.finished_at ? duration((+new Date(t.finished_at) - +new Date(t.started_at)) / 1000) : "…"}</td>
                  <td className="num mono">{formatAmount(t.amount)}</td>
                  <td>{t.registry_run_id && <span className="mono">#{t.registry_run_id} </span>}<Hash value={t.registry_tx} kind="tx" /></td>
                  <td>{t.evidence_hash ? <Link className="hash" href={`/evidence/${t.evidence_hash}`}>{t.evidence_hash.slice(0, 10)}…</Link> : "—"}</td>
                  <td><Hash value={t.evidence_attach_tx} kind="tx" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
