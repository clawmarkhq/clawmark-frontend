import type { Metadata } from "next";
import Link from "next/link";
import { ErrorNotice, Hash } from "@/components/bits";
import { PayoutHasher } from "@/components/PayoutHasher";
import { NETWORK } from "@/lib/config";
import { bpsToPercent, duration, formatAmount } from "@/lib/format";
import { apiGet } from "@/lib/server-api";
import type { Overview, RedemptionTimes } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "How to redeem" };

export default async function RedeemPage() {
  const [overview, times] = await Promise.all([
    apiGet<Overview>("/public/overview"),
    apiGet<{ assets: RedemptionTimes[] }>("/public/redemption-times"),
  ]);
  if (!overview.ok) return <div className="wrap" style={{ paddingTop: 40 }}><ErrorNotice error={overview.error} /></div>;
  const queue = overview.data.contracts.redemption_queue;

  return (
    <div className="wrap">
      <header className="page-head">
        <div className="eyebrow claw">For holders</div>
        <h1>How to redeem</h1>
        <p>
          Redemption is a call on the queue contract. Your tokens go into escrow with the request, so the issuer cannot
          lose them and you can see the deadlines. Clawmark does not hold your keys or sign for you: you submit the
          call from your own account.
        </p>
      </header>

      <div className="grid c2">
        <div className="card">
          <div className="eyebrow">Terms, read live from the queue contract</div>
          {times.ok && times.data.assets.length > 0 ? (
            <table className="t" style={{ marginTop: 10 }}>
              <thead><tr><th>Asset</th><th>Accepted within</th><th>Paid within</th><th>Fee</th><th className="num">Minimum</th></tr></thead>
              <tbody>
                {times.data.assets.map((a) => (
                  <tr key={a.contract}>
                    <td><strong>{a.asset}</strong></td>
                    <td>{a.policy ? duration(a.policy.ack_window_secs) : "—"}</td>
                    <td>{a.policy ? duration(a.policy.settle_window_secs) : "—"}</td>
                    <td>{a.policy ? bpsToPercent(a.policy.fee_bps) : "—"}</td>
                    <td className="num mono">{a.policy ? formatAmount(a.policy.min_amount, a.decimals) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted" style={{ marginTop: 10 }}>Terms are not readable right now.</p>
          )}
          <p className="small muted" style={{ marginTop: 12 }}>
            <Link href="/redemptions">See how long redemptions actually take →</Link>
          </p>
        </div>

        <div className="card">
          <div className="eyebrow">If something goes wrong</div>
          <ul style={{ margin: "10px 0 0", paddingLeft: 18 }} className="stack">
            <li>Not accepted in time: call <code>reclaim</code> once the acceptance deadline has passed and your tokens come back.</li>
            <li>Changed your mind before acceptance: call <code>cancel</code>.</li>
            <li>Rejected: the escrow is returned automatically, with a reason code in the event.</li>
            <li>Paid late: anyone, including you, can call <code>flag_overdue</code> after the payment deadline to put the breach on chain.</li>
          </ul>
        </div>
      </div>

      <div className="section-title"><h2>Request a redemption</h2><span className="muted small">Stellar CLI, {NETWORK}</span></div>
      <div className="card">
        <ol style={{ margin: 0, paddingLeft: 20 }} className="stack">
          <li>
            Hash your payout details (bank account, reference) with SHA-256 and keep the original. Only the hash goes
            on chain; the issuer gets the details from you off chain.
          </li>
        </ol>
        <PayoutHasher />
        <ol start={2} style={{ margin: "14px 0 0", paddingLeft: 20 }} className="stack">
          <li>Call <code>request</code> on the queue from your own account:</li>
        </ol>
        <pre className="json" style={{ marginTop: 14 }}>{`stellar contract invoke \\
  --id ${queue} \\
  --source-account <your-identity> --network ${NETWORK} \\
  -- request \\
  --holder <your G... address> \\
  --asset <asset contract below> \\
  --amount <base units, 7 decimals: 1 token = 10000000> \\
  --payout_ref <64 hex characters, the SHA-256 from step 1>`}</pre>
        <p className="small muted" style={{ marginTop: 12 }}>
          Asset contracts:{" "}
          {overview.data.assets.map((a) => (
            <span key={a.id} style={{ marginRight: 14 }}>{a.id} <Hash value={a.contract} kind="address" keep={8} copy /></span>
          ))}
        </p>
        <p className="small muted" style={{ marginTop: 8 }}>
          Queue contract: <Hash value={queue} kind="address" keep={8} copy />. On testnet the assets have no value and no
          payment is made.
        </p>
      </div>
    </div>
  );
}
