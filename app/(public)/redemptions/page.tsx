import type { Metadata } from "next";
import { Badge, ErrorNotice, Hash } from "@/components/bits";
import { bpsToPercent, dateTime, duration, formatAmount, percent } from "@/lib/format";
import { apiGet } from "@/lib/server-api";
import type { RedemptionTimes, SettledRedemption } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Redemption times" };

export default async function RedemptionsPage() {
  const [times, recent] = await Promise.all([
    apiGet<{ network: string; generated_at: string; assets: RedemptionTimes[] }>("/public/redemption-times"),
    apiGet<{ items: SettledRedemption[] }>("/public/redemptions?limit=50"),
  ]);
  const byContract = new Map((times.ok ? times.data.assets : []).map((a) => [a.contract, a]));

  return (
    <div className="wrap">
      <header className="page-head">
        <div className="eyebrow claw">Public · per asset</div>
        <h1>Redemption times</h1>
        <p>
          How long holders wait to be paid, measured from the holder&apos;s request to the issuer&apos;s settlement.
          Both are timestamped contract events on the redemption queue, so you can check these numbers against the
          chain.
        </p>
      </header>

      {!times.ok && <ErrorNotice error={times.error} />}

      {times.ok &&
        times.data.assets.map((a) => (
          <section key={a.contract} style={{ marginBottom: 40 }}>
            <div className="section-title" style={{ marginTop: 0 }}>
              <h2 className="serif" style={{ fontSize: 34, fontWeight: 400 }}>{a.asset}</h2>
              <Badge tone="neutral" plain>{a.kind === "StellarAsset" ? "Classic asset (SAC)" : "OpenZeppelin RWA"}</Badge>
              {a.enabled === false ? <Badge tone="fail">redemptions paused</Badge> : <Badge tone="pass">accepting requests</Badge>}
              <span className="spacer" />
              <Hash value={a.contract} kind="address" keep={8} />
            </div>

            <div className="grid c4">
              <div className="stat">
                <div className="label">Median to settle</div>
                <div className="value">{duration(a.times.median_settle_secs)}</div>
                <div className="sub">over {a.times.settled} settled</div>
              </div>
              <div className="stat">
                <div className="label">90th percentile</div>
                <div className="value">{duration(a.times.p90_settle_secs)}</div>
                <div className="sub">slowest: {duration(a.times.max_settle_secs)}</div>
              </div>
              <div className="stat">
                <div className="label">Settled on time</div>
                <div className="value">{percent(a.times.on_time_rate)}</div>
                <div className="sub">{a.times.breached} missed a deadline</div>
              </div>
              <div className="stat">
                <div className="label">Median to accept</div>
                <div className="value">{duration(a.times.median_accept_secs)}</div>
                <div className="sub">{a.times.open} open now</div>
              </div>
            </div>

            <div className="grid c2" style={{ marginTop: 16 }}>
              <div className="card">
                <div className="eyebrow">Published policy</div>
                {a.policy ? (
                  <dl className="kv" style={{ marginTop: 12 }}>
                    <dt>Accept within</dt><dd>{duration(a.policy.ack_window_secs)}</dd>
                    <dt>Settle within</dt><dd>{duration(a.policy.settle_window_secs)} of the request</dd>
                    <dt>Fee</dt><dd>{bpsToPercent(a.policy.fee_bps)} ({a.policy.fee_bps} bps)</dd>
                    <dt>Minimum</dt><dd>{formatAmount(a.policy.min_amount, a.decimals)} {a.asset}</dd>
                    <dt>Policy document</dt>
                    <dd>
                      <a href={a.policy.policy_url} target="_blank" rel="noreferrer">Read it</a>
                      <span className="muted small"> · SHA-256 on chain </span>
                      <Hash value={a.policy.policy_hash} keep={8} />
                    </dd>
                  </dl>
                ) : (
                  <p className="muted" style={{ marginTop: 12 }}>Policy not readable from the queue right now.</p>
                )}
              </div>
              <div className="card">
                <div className="eyebrow">Counters kept by the contract</div>
                {a.onchain_stats ? (
                  <dl className="kv" style={{ marginTop: 12 }}>
                    <dt>Requested</dt><dd>{a.onchain_stats.requested}</dd>
                    <dt>Settled</dt>
                    <dd>{a.onchain_stats.settled} · {formatAmount(a.onchain_stats.settled_amount, a.decimals)} {a.asset} burned</dd>
                    <dt>Rejected / cancelled</dt><dd>{a.onchain_stats.rejected} / {a.onchain_stats.cancelled}</dd>
                    <dt>Reclaimed / seized</dt><dd>{a.onchain_stats.reclaimed} / {a.onchain_stats.seized}</dd>
                    <dt>Missed deadline</dt><dd>{a.onchain_stats.breached}</dd>
                    <dt>In escrow now</dt><dd>{formatAmount(a.onchain_stats.escrowed, a.decimals)} {a.asset}</dd>
                  </dl>
                ) : (
                  <p className="muted" style={{ marginTop: 12 }}>Counters not readable from the queue right now.</p>
                )}
              </div>
            </div>
          </section>
        ))}

      <div className="section-title">
        <h2>Recently settled</h2>
        <span className="muted small">Settlement references are kept private. Only their hash is on chain.</span>
      </div>
      {!recent.ok ? (
        <ErrorNotice error={recent.error} />
      ) : recent.data.items.length === 0 ? (
        <div className="card empty">No settled redemptions yet.</div>
      ) : (
        <div className="card flush table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>#</th><th>Asset</th><th className="num">Amount</th><th>Rail</th><th>Requested</th>
                <th className="num">Time to settle</th><th>Deadline</th><th>Settlement tx</th>
              </tr>
            </thead>
            <tbody>
              {recent.data.items.map((r) => {
                const a = byContract.get(r.asset_contract);
                return (
                  <tr key={r.id}>
                    <td className="mono">{r.id}</td>
                    <td>{a?.asset ?? <Hash value={r.asset_contract} kind="address" />}</td>
                    <td className="num mono">{formatAmount(r.amount, a?.decimals ?? 7)}</td>
                    <td className="mono">{r.rail ?? "—"}</td>
                    <td className="nowrap">{dateTime(r.requested_at)}</td>
                    <td className="num mono">{duration(r.settle_secs)}</td>
                    <td>{r.breached ? <Badge tone="fail">missed</Badge> : <Badge tone="pass">met</Badge>}</td>
                    <td><Hash value={r.last_tx} kind="tx" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="small muted" style={{ marginTop: 16 }}>
        {times.ok ? `Generated ${dateTime(times.data.generated_at)} on ${times.data.network}. ` : ""}
        These are testnet figures from Clawmark&apos;s own test redemptions. The sample is small; treat the percentiles
        accordingly.
      </p>
    </div>
  );
}
