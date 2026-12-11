"use client";
import { useState } from "react";
import { Hash, StatusBadge } from "@/components/bits";
import { ConsoleHead, Loading, Message } from "@/components/console";
import { useAssets } from "@/lib/assets";
import { useAction, useData, useSession } from "@/lib/console";
import { isStellarAddress } from "@/lib/verify";
import { dateTime, formatAmount, toBaseUnits } from "@/lib/format";
import { withQuery } from "@/lib/query";
import type { Approval } from "@/lib/types";

const STATUSES = ["", "pending", "executed", "rejected", "failed"];

export default function ApprovalsPage() {
  const { call, can, me } = useSession();
  const assets = useAssets();
  const [status, setStatus] = useState("");
  const { data, error, reload } = useData<Approval[]>(withQuery("/api/approvals", { status }), 8_000);
  const { busy, message, run } = useAction();
  const [form, setForm] = useState({ asset: "", action: "mint", target: "", amount: "", reason: "" });
  const asset = form.asset || assets.list[0]?.id || "";
  const base = toBaseUnits(form.amount);
  const valid = base !== null && base !== "0" && isStellarAddress(form.target.trim()) && form.reason.trim().length >= 3;

  return (
    <>
      <ConsoleHead eyebrow="Four-eyes" title="Mint & burn approvals">
        A maker files a request. A different user with the checker role approves it, and only then does the backend sign
        and submit. For CMUSD, burn is a clawback from the target address.
      </ConsoleHead>
      <Message message={message} />

      {can("maker") && (
        <form className="card" style={{ marginBottom: 24 }} onSubmit={(e) => {
          e.preventDefault();
          run("create", async () => {
            await call("POST", "/api/approvals", { asset, action: form.action, target: form.target.trim(), amount: base, reason: form.reason.trim() });
            setForm({ ...form, target: "", amount: "", reason: "" });
            await reload();
            return "Request filed. A checker has to approve it.";
          });
        }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>New request</div>
          <div className="form-grid">
            <div className="field"><label htmlFor="a">Asset</label>
              <select id="a" value={asset} onChange={(e) => setForm({ ...form, asset: e.target.value })}>{assets.list.map((a) => <option key={a.id}>{a.id}</option>)}</select></div>
            <div className="field"><label htmlFor="act">Action</label>
              <select id="act" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })}><option>mint</option><option>burn</option></select></div>
            <div className="field"><label htmlFor="amt">Amount (whole tokens)</label>
              <input id="amt" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
          </div>
          <div className="stack" style={{ marginTop: 14 }}>
            <div className="field"><label htmlFor="tg">Target address</label>
              <input id="tg" className="mono" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} placeholder="G… or C…" aria-invalid={form.target.trim() !== "" && !isStellarAddress(form.target.trim())} />
              {form.target.trim() !== "" && !isStellarAddress(form.target.trim()) && <div className="small" style={{ color: "var(--fail)" }}>Not a valid Stellar address. Check it for typos.</div>}</div>
            <div className="field"><label htmlFor="rs">Reason (recorded in the audit log)</label>
              <input id="rs" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
            <button className="btn claw" disabled={!!busy || !valid}>{busy === "create" ? "Filing…" : "File request"}</button>
          </div>
        </form>
      )}

      <div className="row" style={{ marginBottom: 14 }} role="group" aria-label="Filter by status">
        {STATUSES.map((s) => <button key={s} className={`btn sm ${status === s ? "" : "ghost"}`} aria-pressed={status === s} onClick={() => setStatus(s)}>{s || "All"}</button>)}
      </div>
      {error && <div className="notice fail">{error}</div>}
      {!data ? <Loading /> : data.length === 0 ? <div className="card empty">{status ? `No ${status} requests.` : "No requests yet."}</div> : (
        <div className="card flush table-wrap">
          <table className="t">
            <thead><tr><th>#</th><th>Request</th><th>Maker</th><th>Status</th><th>Checker</th><th>Transaction</th><th></th></tr></thead>
            <tbody>
              {data.map((r) => {
                const mine = r.maker_id === me.user.id;
                return (
                  <tr key={r.id}>
                    <td className="mono">{r.id}</td>
                    <td>
                      <strong>{r.action}</strong> {formatAmount(r.amount)} {r.asset_id} {r.action === "mint" ? "to" : "from"} <Hash value={r.target} kind="address" />
                      <div className="small muted">{r.reason}</div>
                    </td>
                    <td>{r.maker_name}<div className="small muted">{dateTime(r.created_at)}</div></td>
                    <td><StatusBadge status={r.status} />{r.error && <div className="small" style={{ color: "var(--fail)", maxWidth: 240 }}>{r.error}</div>}</td>
                    <td>{r.checker_name ?? "—"}{r.decision_note && <div className="small muted">{r.decision_note}</div>}</td>
                    <td><Hash value={r.tx_hash} kind="tx" /></td>
                    <td className="right nowrap">
                      {r.status === "pending" && can("checker") && (mine ? <span className="small muted">your own request</span> : (
                        <span className="row" style={{ justifyContent: "flex-end", gap: 6 }}>
                          <button className="btn sm" disabled={!!busy} onClick={() => run(`ap${r.id}`, async () => { const x = await call<Approval>("POST", `/api/approvals/${r.id}/approve`, {}); await reload(); return x.status === "executed" ? `Request ${r.id} executed.` : `Request ${r.id} ${x.status}: ${x.error ?? ""}`; })}>Approve</button>
                          <button className="btn sm danger" disabled={!!busy} onClick={() => run(`rj${r.id}`, async () => { await call("POST", `/api/approvals/${r.id}/reject`, {}); await reload(); return `Request ${r.id} rejected.`; })}>Reject</button>
                        </span>
                      ))}
                    </td>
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
