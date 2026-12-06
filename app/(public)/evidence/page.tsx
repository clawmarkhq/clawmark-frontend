import type { Metadata } from "next";
import Link from "next/link";
import { ErrorNotice, Hash, StatusBadge } from "@/components/bits";
import { dateTime, duration, formatAmount } from "@/lib/format";
import { apiGet } from "@/lib/server-api";
import type { ControlTestSummary, Overview } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Control evidence" };

export default async function EvidencePage() {
  const [tests, overview] = await Promise.all([
    apiGet<{ items: ControlTestSummary[] }>("/public/control-tests"),
    apiGet<Overview>("/public/overview"),
  ]);

  return (
    <div className="wrap">
      <header className="page-head">
        <div className="eyebrow claw">Public · signed</div>
        <h1>Control evidence</h1>
        <p>
          Each control test freezes a test holder, checks that transfers are blocked, unfreezes the holder and claws
          tokens back, all on chain. The control registry contract records the run, and the backend signs an evidence
          pack listing every transaction. The pack&apos;s hash is written to the registry, so the file can&apos;t be
          changed without the change showing.
        </p>
      </header>

      {overview.ok && (
        <p className="small muted" style={{ marginBottom: 16 }}>
          Control registry: <Hash value={overview.data.contracts.control_registry} kind="address" keep={10} />
        </p>
      )}

      {!tests.ok ? (
        <ErrorNotice error={tests.error} />
      ) : tests.data.items.length === 0 ? (
        <div className="card empty">No finished control tests yet.</div>
      ) : (
        <div className="card flush table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>Test</th><th>Asset</th><th>Result</th><th>Finished</th><th className="num">Took</th>
                <th className="num">Amount</th><th>Registry run</th><th>Evidence pack</th><th>Hash anchored</th>
              </tr>
            </thead>
            <tbody>
              {tests.data.items.map((t) => (
                <tr key={t.id}>
                  <td className="mono">#{t.id}</td>
                  <td>{t.asset_id}</td>
                  <td><StatusBadge status={t.status} /></td>
                  <td className="nowrap">{dateTime(t.finished_at)}</td>
                  <td className="num mono">
                    {t.finished_at ? duration((new Date(t.finished_at).getTime() - new Date(t.started_at).getTime()) / 1000) : "—"}
                  </td>
                  <td className="num mono">{formatAmount(t.amount)}</td>
                  <td>
                    {t.registry_run_id ? <span className="mono">#{t.registry_run_id} </span> : null}
                    <Hash value={t.registry_tx} kind="tx" />
                  </td>
                  <td>
                    {t.evidence_hash ? (
                      <Link className="hash" href={`/evidence/${t.evidence_hash}`}>{t.evidence_hash.slice(0, 12)}…</Link>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td><Hash value={t.evidence_attach_tx} kind="tx" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
