"use client";
import { useState } from "react";
import { StatusBadge } from "@/components/bits";
import { CopyButton } from "@/components/CopyButton";
import { ConsoleHead, Loading, Message } from "@/components/console";
import { useAction, useData, useSession } from "@/lib/console";
import { dateTime, isHttpUrl } from "@/lib/format";
import type { Delivery, Webhook } from "@/lib/types";

function Deliveries({ id }: { id: number }) {
  const { call } = useSession();
  const { data, reload } = useData<Delivery[]>(`/api/webhooks/${id}/deliveries`, 10_000);
  const { busy, run } = useAction();
  if (!data) return <div className="small muted">Loading…</div>;
  if (!data.length) return <div className="small muted">No deliveries yet.</div>;
  return (
    <table className="t"><thead><tr><th>Event</th><th>Status</th><th className="num">Attempts</th><th>HTTP</th><th>Created</th><th></th></tr></thead>
      <tbody>{data.slice(0, 8).map((d) => (
        <tr key={d.id}><td><span className="mono small">{d.event_type}</span><div className="small muted">{d.event_id}</div></td>
          <td><StatusBadge status={d.status} /></td><td className="num mono">{d.attempts}</td>
          <td className="mono">{d.last_status ?? "—"}{d.last_error && <div className="small" style={{ color: "var(--fail)" }}>{d.last_error}</div>}</td>
          <td className="nowrap small">{dateTime(d.created_at)}</td>
          <td className="right">{d.status === "failed" && (
            <button className="btn sm ghost" disabled={!!busy} onClick={() => run(d.id, async () => { await call("POST", `/api/webhooks/deliveries/${d.id}/retry`); await reload(); })}>Retry</button>)}</td></tr>))}</tbody></table>
  );
}

export default function WebhooksPage() {
  const { call } = useSession();
  const { data, error, reload } = useData<{ event_types: string[]; items: Webhook[] }>("/api/webhooks");
  const { busy, message, run } = useAction();
  const [url, setUrl] = useState("");
  const [all, setAll] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [secret, setSecret] = useState<string | null>(null);

  return (
    <>
      <ConsoleHead eyebrow="Integrations" title="Webhooks">
        Signed with HMAC-SHA256 in the <code>Clawmark-Signature</code> header and retried with backoff, up to 8 attempts.
      </ConsoleHead>
      <Message message={message} />
      {secret && (
        <div className="notice pass" style={{ marginBottom: 16 }}>
          Signing secret (shown once, copy it now): <code style={{ overflowWrap: "anywhere" }}>{secret}</code> <CopyButton value={secret} label="signing secret" />
        </div>
      )}
      <form className="card" style={{ marginBottom: 24 }} onSubmit={(e) => {
        e.preventDefault();
        run("add", async () => {
          const r = await call<{ id: number; secret: string }>("POST", "/api/webhooks", { url, event_types: all ? ["*"] : picked });
          setSecret(r.secret); setUrl(""); await reload();
          return `Subscription ${r.id} created.`;
        });
      }}>
        <div className="field"><label htmlFor="u">Endpoint URL</label><input id="u" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/clawmark" aria-invalid={url.trim() !== "" && !isHttpUrl(url)} />
          {url.trim() !== "" && !isHttpUrl(url) && <div className="small" style={{ color: "var(--fail)" }}>Enter a full URL starting with http:// or https://</div>}</div>
        <label className="row small" style={{ margin: "12px 0", gap: 8 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={all} onChange={(e) => setAll(e.target.checked)} /> All events
        </label>
        {!all && data && (
          <div className="row small" style={{ marginBottom: 12 }}>
            {data.event_types.map((t) => (
              <label key={t} className="row" style={{ gap: 4 }}>
                <input type="checkbox" style={{ width: "auto" }} checked={picked.includes(t)} onChange={(e) => setPicked(e.target.checked ? [...picked, t] : picked.filter((x) => x !== t))} />
                <span className="mono">{t}</span>
              </label>
            ))}
          </div>
        )}
        <div className="row">
          <button className="btn claw" disabled={!!busy || !isHttpUrl(url) || (!all && !picked.length)}>Add endpoint</button>
          <button type="button" className="btn ghost" disabled={!!busy} onClick={() => run("test", async () => { await call("POST", "/api/webhooks/test"); return "Test event queued."; })}>Send test event</button>
        </div>
      </form>
      {error && <div className="notice fail">{error}</div>}
      {!data ? <Loading /> : data.items.length === 0 ? <div className="card empty">No endpoints yet.</div> : (
        <div className="stack">
          {data.items.map((w) => (
            <div key={w.id} className="card" style={{ opacity: w.active ? 1 : 0.55 }}>
              <div className="row between">
                <div><strong className="mono">{w.url}</strong>
                  <div className="small muted">#{w.id} · {w.event_types.join(", ")} · {w.active ? "active" : "disabled"}</div></div>
                {w.active && (
                  <span className="row" style={{ gap: 8 }}>
                    <button className="btn sm ghost" disabled={!!busy} onClick={() => {
                      if (!window.confirm("Rotate the signing secret? The old one keeps signing alongside the new one for 24 hours.")) return;
                      run(`r${w.id}`, async () => {
                        const r = await call<{ secret: string; old_secret_valid_until: string }>("POST", `/api/webhooks/${w.id}/rotate-secret`);
                        setSecret(r.secret);
                        return `New secret for endpoint ${w.id} is shown above. The old secret also signs until ${dateTime(r.old_secret_valid_until)}.`;
                      });
                    }}>Rotate secret</button>
                    <button className="btn sm danger" disabled={!!busy} onClick={() => run(`d${w.id}`, async () => { await call("DELETE", `/api/webhooks/${w.id}`); await reload(); return "Endpoint disabled."; })}>Disable</button>
                  </span>
                )}
              </div>
              <div className="card flush table-wrap" style={{ marginTop: 14 }}><Deliveries id={w.id} /></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
