import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { Badge, ErrorNotice, Hash, SimulatedLabel, StatusBadge } from "@/components/bits";
import { BROWSER_API_URL } from "@/lib/config";
import { dateTime, formatAmount } from "@/lib/format";
import { apiGet } from "@/lib/server-api";
import type { ControlTestSummary, EvidencePack } from "@/lib/types";
import { VerifyPanel } from "./VerifyPanel";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ hash: string }> }): Promise<Metadata> {
  const { hash } = await params;
  return { title: `Evidence ${hash.slice(0, 10)}` };
}

export default async function EvidencePackPage({ params }: { params: Promise<{ hash: string }> }) {
  const { hash } = await params;
  if (!/^[0-9a-f]{64}$/.test(hash)) notFound();

  const [pack, tests] = await Promise.all([
    apiGet<EvidencePack>(`/public/evidence/${hash}.json`),
    apiGet<{ items: ControlTestSummary[] }>("/public/control-tests"),
  ]);
  if (!pack.ok && /No evidence pack/.test(pack.error)) notFound();
  if (!pack.ok) return <div className="wrap" style={{ paddingTop: 40 }}><ErrorNotice error={pack.error} /></div>;

  const p = pack.data;
  const row = tests.ok ? tests.data.items.find((t) => t.evidence_hash === hash) : undefined;

  return (
    <div className="wrap">
      <header className="page-head">
        <div className="eyebrow claw">
          <Link href="/evidence">Control evidence</Link> · test #{p.test_id}
        </div>
        <h1>
          {p.asset.id} control test {p.summary.passed ? "passed" : "failed"}
        </h1>
        <p>
          {p.asset.kind === "StellarAsset" ? "Classic asset through its Stellar Asset Contract" : "OpenZeppelin RWA token"} on{" "}
          {p.network}. Test holder <Hash value={p.holder} kind="address" />, amount {formatAmount(p.amount)} {p.asset.id}.
          Ran {dateTime(p.started_at)}.
        </p>
      </header>

      <VerifyPanel pack={p as unknown as Record<string, unknown>} expectedHash={hash} />

      <div className="grid c2" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="eyebrow">Signature</div>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>Algorithm</dt><dd className="mono">{p.signature?.algorithm ?? "unsigned"}</dd>
            <dt>Signer</dt><dd><Hash value={p.signature?.signer} kind="address" keep={10} copy /></dd>
            <dt>Pack hash</dt><dd><span className="hash" style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>{hash}</span> <CopyButton value={hash} label="pack hash" /></dd>
            <dt>Anchored by</dt><dd><Hash value={row?.evidence_attach_tx} kind="tx" keep={10} copy /></dd>
            <dt>Download</dt>
            <dd>
              {row?.evidence_uri ? <a href={row.evidence_uri} target="_blank" rel="noreferrer">Published file</a> : null}
              {row?.evidence_uri ? " · " : null}
              <a href={`${BROWSER_API_URL}/public/evidence/${hash}.json`} target="_blank" rel="noreferrer">From the API</a>
            </dd>
          </dl>
        </div>
        <div className="card">
          <div className="eyebrow">Registry run</div>
          {p.registry_run ? (
            <dl className="kv" style={{ marginTop: 12 }}>
              <dt>Run</dt><dd className="mono">#{p.registry_run.run_id} <StatusBadge status={p.registry_run.passed ? "passed" : "failed"} /></dd>
              <dt>Transaction</dt><dd><Hash value={p.registry_run.tx_hash} kind="tx" keep={10} /> · ledger {p.registry_run.ledger}</dd>
              <dt>Authorized by</dt><dd><Hash value={p.registry_run.authorizer} kind="address" /></dd>
              <dt>Attester</dt><dd><Hash value={p.registry_run.attester} kind="address" /></dd>
              <dt>Holder balance</dt>
              <dd className="mono">{formatAmount(p.registry_run.balance_before)} → {formatAmount(p.registry_run.balance_after)}</dd>
              <dt>Controls</dt>
              <dd>
                {p.registry_run.steps.map((s) => (
                  <span key={s.control} style={{ marginRight: 6 }}>
                    <Badge tone={s.call_ok && s.probe_ok ? "pass" : "fail"}>{s.control}</Badge>
                  </span>
                ))}
              </dd>
            </dl>
          ) : (
            <p className="muted" style={{ marginTop: 12 }}>No registry run in this pack.</p>
          )}
        </div>
      </div>

      <div className="section-title"><h2>Steps</h2></div>
      <div className="card flush table-wrap">
        <table className="t">
          <thead>
            <tr><th>Step</th><th>Expected</th><th>Result</th><th>Transaction</th><th>Ledger</th><th>Result code</th></tr>
          </thead>
          <tbody>
            {p.steps.map((s) => (
              <tr key={s.name}>
                <td>
                  <div className="mono" style={{ fontSize: 12.5 }}>{s.name}</div>
                  <div className="small muted">{s.description}</div>
                </td>
                <td className="small">{s.expected}</td>
                <td>
                  <StatusBadge status={s.passed ? "passed" : "failed"} /> {s.simulated ? <SimulatedLabel /> : null}
                </td>
                <td>{s.tx_hash ? <Hash value={s.tx_hash} kind="tx" /> : <span className="muted small">{s.simulated ? "not submitted" : "—"}</span>}</td>
                <td className="mono">{s.ledger ?? "—"}</td>
                <td className="mono small">{[s.result_code, ...(s.op_result_codes ?? [])].filter(Boolean).join(" · ") || s.error || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {p.notes.length > 0 && (
        <>
          <div className="section-title"><h2>Notes</h2></div>
          <ul className="card" style={{ margin: 0, paddingLeft: 40 }}>
            {p.notes.map((n, i) => <li key={i} style={{ marginBottom: 6 }}>{n}</li>)}
          </ul>
        </>
      )}

      <div className="section-title"><h2>Preflight</h2><span className="muted small">State read before the test started</span></div>
      <pre className="json">{JSON.stringify(p.preflight, null, 2)}</pre>
    </div>
  );
}
