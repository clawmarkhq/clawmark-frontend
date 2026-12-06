"use client";
import { useEffect, useState } from "react";
import { verifyPack, type VerifyResult } from "@/lib/verify";

/** Recomputes the pack hash and checks the signature locally. */
export function VerifyPanel({ pack, expectedHash }: { pack: Record<string, unknown>; expectedHash: string }) {
  const [result, setResult] = useState<VerifyResult | null>(null);

  useEffect(() => {
    verifyPack(pack).then(setResult);
  }, [pack]);

  if (!result) return <div className="notice info">Checking the pack in your browser…</div>;

  const ok = result.hashMatches && result.computedHash === expectedHash && result.signatureValid === true;
  return (
    <div className={`notice ${ok ? "pass" : "fail"}`}>
      <strong>{ok ? "Verified in your browser." : "Verification failed."}</strong>
      <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
        <li>
          Hash recomputed from the pack: <span className="hash">{result.computedHash}</span>{" "}
          {result.computedHash === expectedHash ? "matches the requested hash" : "does NOT match the requested hash"}
          {result.hashMatches ? " and the signed hash." : ", and does not match the signed hash."}
        </li>
        <li>
          Ed25519 signature:{" "}
          {result.signatureValid === true ? "valid for the signer address." : result.signatureValid === false ? "INVALID." : (result.error ?? "not checked.")}
        </li>
      </ul>
      <p className="small muted" style={{ marginTop: 8 }}>
        This checks the file itself. To check that every transaction happened as the pack says, follow the links below
        or run <code>npm run evidence:verify</code> in clawmark-backend.
      </p>
    </div>
  );
}
