"use client";
import { Badge, StatusBadge } from "@/components/bits";
import { ConsoleHead, Loading, Message } from "@/components/console";
import { useAction, useData, useSession } from "@/lib/console";
import { dateTime, relTime } from "@/lib/format";
import type { Alert, Snapshot } from "@/lib/types";

const show = (v: unknown) => (typeof v === "object" ? JSON.stringify(v) : String(v));

export default function MonitorPage() {
  const { call, can } = useSession();
  const snaps = useData<Snapshot[]>("/api/monitor", 15_000);
  const alerts = useData<Alert[]>("/api/alerts", 15_000);
  const { busy, message, run } = useAction();

  return (
    <>
      <ConsoleHead eyebrow="Monitor" title="Issuer monitor & alerts"
        actions={can("operator") && (
          <button className="btn" disabled={!!busy} onClick={() => run("poll", async () => {
            const r = await call<{ checked: number; alerts: number }>("POST", "/api/monitor/poll");
            await Promise.all([snaps.reload(), alerts.reload()]);
            return `Checked ${r.checked} targets, ${r.alerts} new alert(s).`;
          })}>{busy ? "Checking…" : "Check now"}</button>
        )}>
        Signers, thresholds, auth flags, SAC admin, token roles and queue configuration, compared with the last snapshot.
      </ConsoleHead>
      <Message message={message} />

      <div className="section-title" style={{ marginTop: 0 }}><h2>Alerts</h2></div>
      {!alerts.data ? <Loading /> : alerts.data.length === 0 ? <div className="card empty">No alerts.</div> : (
        <div className="card flush table-wrap">
          <table className="t">
            <thead><tr><th>Severity</th><th>What changed</th><th>When</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {alerts.data.map((a) => (
                <tr key={a.id}>
                  <td><StatusBadge status={a.severity} /></td>
                  <td>
                    {a.summary}
                    {a.details.changes?.map((c) => (
                      <div key={c.path} className="small mono muted">{c.path}: {show(c.before)} → {show(c.after)}</div>
                    ))}
                  </td>
                  <td className="nowrap small">{dateTime(a.created_at)}</td>
                  <td className="small">{a.acknowledged_at ? <>acknowledged by {a.acknowledged_by_name}</> : <Badge tone="warn">open</Badge>}</td>
                  <td className="right">
                    {!a.acknowledged_at && can("operator") && (
                      <button className="btn sm ghost" disabled={!!busy} onClick={() => run(`ack${a.id}`, async () => {
                        await call("POST", `/api/alerts/${a.id}/ack`);
                        await alerts.reload();
                      })}>Acknowledge</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="section-title"><h2>Latest snapshots</h2></div>
      {!snaps.data ? <Loading /> : (
        <div className="grid c2">
          {snaps.data.map((s) => (
            <div key={s.target} className="card">
              <div className="row between">
                <h3>{s.label}</h3>
                <span className="small muted">{relTime(s.taken_at)} · ledger {s.ledger ?? "—"}</span>
              </div>
              <div className="small mono muted" style={{ margin: "4px 0 10px", overflowWrap: "anywhere" }}>{s.target}</div>
              <pre className="json">{JSON.stringify(s.snapshot, null, 2)}</pre>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
