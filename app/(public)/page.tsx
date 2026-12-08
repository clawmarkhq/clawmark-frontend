import Link from "next/link";
import { Hash, StatusBadge } from "@/components/bits";
import { Marks } from "@/components/Marks";
import { REPOS } from "@/lib/config";
import { dateTime, duration, percent } from "@/lib/format";
import { apiGet } from "@/lib/server-api";
import type { ControlTestSummary, Overview, RedemptionTimes } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Landing() {
  const [health, overview, times, tests] = await Promise.all([
    apiGet<{ latest_ledger: number; network: string }>("/health"),
    apiGet<Overview>("/public/overview"),
    apiGet<{ assets: RedemptionTimes[] }>("/public/redemption-times"),
    apiGet<{ items: ControlTestSummary[] }>("/public/control-tests"),
  ]);

  const assets = times.ok ? times.data.assets : [];
  const settled = assets.reduce((n, a) => n + a.times.settled, 0);
  const lastTest = tests.ok ? tests.data.items[0] : undefined;
  const cmusd = assets.find((a) => a.kind === "StellarAsset");
  // The median across assets is not meaningful, so show the asset with the most settlements.
  const busiest = [...assets].sort((a, b) => b.times.settled - a.times.settled)[0];

  return (
    <>
      <section className="hero">
        <div className="hero-marks"><Marks size={520} stroke={1.6} /></div>
        <div className="wrap">
          <div className="eyebrow claw">Open source · Stellar · Soroban</div>
          <h1>
            Show you can freeze, claw back and <em>redeem</em> before anyone asks.
          </h1>
          <p className="lede">
            Clawmark is an issuer control and redemption desk for regulated assets on Stellar. It tests freeze and
            clawback on chain and signs the evidence, watches the issuer account for changes, puts every mint and burn
            behind a second approver, and runs a redemption queue whose deadlines anyone can check.
          </p>
          <div className="row">
            <Link href="/redemptions" className="btn claw">Redemption times</Link>
            <Link href="/evidence" className="btn ghost">Control evidence</Link>
            <Link href="/console" className="btn ghost">Issuer console</Link>
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="live">
          <div>
            <div className="label">Network</div>
            <div className="value">{health.ok ? health.data.network : "—"}</div>
            <div className="sub">{health.ok ? `ledger ${health.data.latest_ledger.toLocaleString("en-US")}` : "backend unreachable"}</div>
          </div>
          <div>
            <div className="label">Assets under control</div>
            <div className="value">{overview.ok ? overview.data.assets.length : "—"}</div>
            <div className="sub">{overview.ok ? overview.data.assets.map((a) => a.id).join(" · ") : ""}</div>
          </div>
          <div>
            <div className="label">Redemptions settled</div>
            <div className="value">{times.ok ? settled : "—"}</div>
            <div className="sub">burned on chain, test references</div>
          </div>
          <div>
            <div className="label">Median time to settle</div>
            <div className="value">{busiest?.times.median_settle_secs != null ? duration(busiest.times.median_settle_secs) : "—"}</div>
            <div className="sub">{busiest ? `${busiest.asset}, ${percent(busiest.times.on_time_rate)} on time` : ""}</div>
          </div>
          <div>
            <div className="label">Last control test</div>
            <div className="value">{lastTest ? <StatusBadge status={lastTest.status} /> : "—"}</div>
            <div className="sub">{lastTest ? `${lastTest.asset_id}, ${dateTime(lastTest.finished_at)}` : "none yet"}</div>
          </div>
        </div>
      </section>

      <section className="wrap why">
        <div>
          <div className="eyebrow">Why</div>
          <h2 style={{ marginTop: 10 }}>Issuers have to show the controls work, not just that they exist.</h2>
        </div>
        <div className="body">
          <p>
            The U.S. GENIUS Act requires payment stablecoin issuers to have the technical ability to freeze, seize and
            burn tokens under a lawful order, and to publish their redemption policy. Under the EU&apos;s MiCA, holders
            of e-money tokens can redeem at par at any time.
          </p>
          <p>
            Both come down to two questions an auditor, a bank partner or a holder can ask: can the issuer actually act
            on the token today, and do holders get paid on time? Clawmark answers both with records on chain: control
            runs in a registry contract, signed evidence packs, and a redemption queue with deadlines.
          </p>
          <p className="small muted">Clawmark is software, not legal advice.</p>
        </div>
      </section>

      <section className="wrap" id="how">
        <div className="modules">
          <div className="module">
            <div className="num">01 · Control tests</div>
            <h3>Freeze, clawback and authorization, tested on chain.</h3>
            <p>
              A scripted test freezes a test holder, then shows with real transactions that the frozen holder can&apos;t
              send and an unauthorized holder can&apos;t receive. It unfreezes the holder and claws tokens back. The
              control registry contract records each result. The backend signs an evidence pack listing every
              transaction hash and ledger, and writes the pack&apos;s hash on chain.
            </p>
            <p className="where"><Link href="/evidence">See the evidence packs →</Link></p>
          </div>
          <div className="module">
            <div className="num">02 · Issuer monitor</div>
            <h3>Know the moment control changes hands.</h3>
            <p>
              Clawmark checks the issuer account&apos;s signers, thresholds and auth flags, the asset contract&apos;s
              admin, RWA token roles and the queue admin on every poll. Losing the ability to freeze or claw back
              raises a critical alert, sent out as a signed webhook.
            </p>
          </div>
          <div className="module">
            <div className="num">03 · Maker-checker</div>
            <h3>No single person can mint or burn.</h3>
            <p>
              One person files a mint or burn request and a different person approves it. Only then does the backend
              sign the transaction. The rule is enforced in code and again by a database constraint, and every
              decision goes to the audit log.
            </p>
          </div>
          <div className="module">
            <div className="num">04 · Redemption queue</div>
            <h3>Redemptions with deadlines anyone can check.</h3>
            <p>
              A holder&apos;s tokens go into escrow in the queue contract with each request. The issuer accepts, pays
              off chain, then settles: the escrow is burned and a hash of the payment reference is written on chain.
              Times to settle are public, per asset.
            </p>
            <p className="where"><Link href="/redemptions">See redemption times →</Link></p>
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="section-title">
          <h2>A redemption, step by step</h2>
          <span className="muted small">
            {cmusd?.policy
              ? `Windows shown are the live ${cmusd.asset} policy: ${duration(cmusd.policy.ack_window_secs)} to accept, ${duration(cmusd.policy.settle_window_secs)} to settle.`
              : "Each asset sets its own windows in its on-chain policy."}
          </span>
        </div>
        <div className="flow">
          <div className="step">
            <div className="eyebrow">Holder</div>
            <h4>Request</h4>
            <p>Tokens move into escrow in the queue contract. Both deadlines start now. The holder can cancel until the request is accepted.</p>
          </div>
          <div className="step">
            <div className="eyebrow">Operator · {cmusd?.policy ? duration(cmusd.policy.ack_window_secs) : "ack window"}</div>
            <h4>Accept or reject</h4>
            <p>Reject returns the escrow with a reason. If the issuer says nothing by the deadline, the holder can reclaim the tokens.</p>
          </div>
          <div className="step">
            <div className="eyebrow">Issuer · off chain</div>
            <h4>Pay</h4>
            <p>Cash goes out on the payout rail the holder named. The payment reference stays private in the backend.</p>
          </div>
          <div className="step">
            <div className="eyebrow">Operator · {cmusd?.policy ? duration(cmusd.policy.settle_window_secs) : "settle window"}</div>
            <h4>Settle</h4>
            <p>The escrow is burned and the reference&apos;s hash goes on chain. Anyone can flag a request that misses its deadline.</p>
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="section-title">
          <h2>Works with both token models</h2>
        </div>
        <div className="grid c2">
          <div className="card">
            <div className="eyebrow">Classic asset · Stellar Asset Contract</div>
            <h3 style={{ marginTop: 8 }}>CMUSD</h3>
            <p className="muted small" style={{ marginTop: 6 }}>
              Freeze through trustline authorization, seizure through clawback. Needs the issuer&apos;s AUTH_REQUIRED,
              AUTH_REVOCABLE and AUTH_CLAWBACK_ENABLED flags.
            </p>
          </div>
          <div className="card">
            <div className="eyebrow">OpenZeppelin RWA token · Soroban</div>
            <h3 style={{ marginTop: 8 }}>CMFUND</h3>
            <p className="muted small" style={{ marginTop: 6 }}>
              Freeze through the token&apos;s address freeze, burn through its role-gated burn. Compliance and identity
              checks are pluggable contracts.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="section-title">
          <h2>Deployed contracts</h2>
          <span className="muted small">{overview.ok ? overview.data.network : ""}</span>
        </div>
        {overview.ok ? (
          <div className="card flush table-wrap">
            <table className="t">
              <thead>
                <tr><th>Contract</th><th>Address</th><th>Notes</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>Redemption queue</td>
                  <td><Hash value={overview.data.contracts.redemption_queue} kind="address" keep={10} copy /></td>
                  <td className="muted">Escrow, deadlines, settlement events. Not upgradeable.</td>
                </tr>
                <tr>
                  <td>Control registry</td>
                  <td><Hash value={overview.data.contracts.control_registry} kind="address" keep={10} copy /></td>
                  <td className="muted">Atomic control runs and evidence hashes.</td>
                </tr>
                {overview.data.assets.map((a) => (
                  <tr key={a.id}>
                    <td>{a.id} {a.kind === "StellarAsset" ? "SAC" : "token"}</td>
                    <td><Hash value={a.contract} kind="address" keep={10} copy /></td>
                    <td className="muted">{a.kind === "StellarAsset" ? "Classic asset" : "OpenZeppelin RWA"} · test asset</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="notice fail">{overview.error}</div>
        )}
        <p className="small muted" style={{ marginTop: 14 }}>
          Source and deploy scripts: <a href={REPOS.contracts}>clawmark-contracts</a>.
        </p>
      </section>
    </>
  );
}
