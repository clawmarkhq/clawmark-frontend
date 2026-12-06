"use client";
import Link from "next/link";
import { Badge, Hash, StatusBadge } from "@/components/bits";
import { ConsoleHead, Loading } from "@/components/console";
import { useData, useSession } from "@/lib/console";
import { dateTime, duration, formatAmount, percent, relTime } from "@/lib/format";
import type { Alert, RedemptionTimes } from "@/lib/types";

interface OverviewData {
  counts: { open_redemptions: number; overdue: number; open_alerts: number; pending_approvals: number; running_tests: number };
  last_control_tests: { asset_id: string; id: number; status: string; finished_at: string; evidence_hash: string | null; registry_run_id: string | null }[];
  assets: RedemptionTimes[];
}

const SIGNER_LABELS: Record<string, string> = {
  issuer: "Issuer (CMUSD SAC admin)",
  operator: "Queue operator / RWA manager",
  attester: "Evidence attester",
  testHolder: "Control-test holder",
  queueAdmin: "Queue admin",
};

export default function ConsoleOverview() {
  const { me } = useSession();
  const { data, error } = useData<OverviewData>("/api/overview", 15_000);
  const alerts = useData<Alert[]>("/api/alerts?open=1", 15_000);

  return (
    <>
      <ConsoleHead eyebrow={`Console · ${me.network}`} title={`Good to see you, ${me.user.name}.`}>
        What needs attention across redemptions, controls and the issuer account. Figures refresh every 15 seconds.
      </ConsoleHead>
      {error && <div className="notice fail">{error}</div>}
      {!data ? (
        <Loading />
      ) : (
        <>
          <div className="grid c5">
            <Link href="/console/redemptions" className="stat" style={{ textDecoration: "none" }}>
              <div className="label">Open redemptions</div>
              <div className="value">{data.counts.open_redemptions}</div>
              <div className="sub">requested or accepted</div>
            </Link>
            <Link href="/console/redemptions" className={`stat ${data.counts.overdue ? "alert" : ""}`} style={{ textDecoration: "none" }}>
              <div className="label">Past settle deadline</div>
              <div className="value">{data.counts.overdue}</div>
              <div className="sub">still open</div>
            </Link>
            <Link href="/console/monitor" className={`stat ${data.counts.open_alerts ? "alert" : ""}`} style={{ textDecoration: "none" }}>
              <div className="label">Open alerts</div>
              <div className="value">{data.counts.open_alerts}</div>
              <div className="sub">not acknowledged</div>
            </Link>
            <Link href="/console/approvals" className="stat" style={{ textDecoration: "none" }}>
              <div className="label">Awaiting checker</div>
              <div className="value">{data.counts.pending_approvals}</div>
              <div className="sub">mint and burn requests</div>
            </Link>
            <Link href="/console/controls" className="stat" style={{ textDecoration: "none" }}>
              <div className="label">Tests running</div>
              <div className="value">{data.counts.running_tests}</div>
              <div className="sub">control tests</div>
            </Link>
          </div>

          <div className="section-title"><h2>Assets</h2></div>
          <div className="card flush table-wrap">
            <table className="t">
              <thead>
                <tr>
                  <th>Asset</th><th>Queue</th><th className="num">Open</th><th className="num">In escrow</th>
                  <th className="num">Median settle</th><th className="num">On time</th><th>Last control test</th>
                </tr>
              </thead>
              <tbody>
                {data.assets.map((a) => {
                  const test = data.last_control_tests.find((t) => t.asset_id === a.asset);
                  return (
                    <tr key={a.contract}>
                      <td><strong>{a.asset}</strong> <span className="muted small">{a.kind === "StellarAsset" ? "SAC" : "OZ RWA"}</span></td>
                      <td>{a.enabled === false ? <Badge tone="fail">paused</Badge> : <Badge tone="pass">enabled</Badge>}</td>
                      <td className="num mono">{a.times.open}</td>
                      <td className="num mono">{a.onchain_stats ? formatAmount(a.onchain_stats.escrowed, a.decimals) : "—"}</td>
                      <td className="num mono">{duration(a.times.median_settle_secs)}</td>
                      <td className="num mono">{percent(a.times.on_time_rate)}</td>
                      <td>
                        {test ? (
                          <span className="row" style={{ gap: 8 }}>
                            <StatusBadge status={test.status} />
                            <span className="small muted">{relTime(test.finished_at)}</span>
                            {test.evidence_hash && <Link className="small" href={`/evidence/${test.evidence_hash}`}>evidence</Link>}
                          </span>
                        ) : (
                          <span className="muted small">never run</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="grid c2" style={{ marginTop: 32 }}>
        <div>
          <div className="section-title" style={{ marginTop: 0 }}>
            <h2>Open alerts</h2>
            <Link href="/console/monitor" className="small">All alerts</Link>
          </div>
          <div className="card flush">
            {!alerts.data ? (
              <div className="empty">Loading…</div>
            ) : alerts.data.length === 0 ? (
              <div className="empty">No open alerts.</div>
            ) : (
              <table className="t">
                <tbody>
                  {alerts.data.slice(0, 6).map((a) => (
                    <tr key={a.id}>
                      <td style={{ width: 1 }}><StatusBadge status={a.severity} /></td>
                      <td>{a.summary}<div className="small muted">{dateTime(a.created_at)}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div>
          <div className="section-title" style={{ marginTop: 0 }}>
            <h2>Signing keys held by the backend</h2>
          </div>
          <div className="card">
            <p className="small muted" style={{ marginBottom: 12 }}>
              Testnet only. The backend refuses to sign on any other network; production needs an HSM, KMS or external signer.
            </p>
            <dl className="kv">
              {Object.entries(me.signers).map(([k, v]) => (
                <div key={k} style={{ display: "contents" }}>
                  <dt>{SIGNER_LABELS[k] ?? k}</dt>
                  <dd>{v ? <Badge tone="pass">configured</Badge> : <Badge tone="warn">missing</Badge>}</dd>
                </div>
              ))}
              <dt>Queue contract</dt><dd><Hash value={me.contracts.redemption_queue} kind="address" /></dd>
              <dt>Control registry</dt><dd><Hash value={me.contracts.control_registry} kind="address" /></dd>
            </dl>
          </div>
        </div>
      </div>
    </>
  );
}
