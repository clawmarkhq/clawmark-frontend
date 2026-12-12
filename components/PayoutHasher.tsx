"use client";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { sha256Hex } from "@/lib/hash";

/**
 * Turns payout details into the `payout_ref` hash for a redemption request.
 * The hashing happens in this browser with Web Crypto. Nothing is sent
 * anywhere, and the text is not stored.
 */
export function PayoutHasher() {
  const [text, setText] = useState("");
  const [hash, setHash] = useState("");

  useEffect(() => {
    let current = true;
    if (text === "") {
      setHash("");
      return;
    }
    sha256Hex(text).then((h) => current && setHash(h));
    return () => {
      current = false;
    };
  }, [text]);

  return (
    <div className="field" style={{ marginTop: 14 }}>
      <label htmlFor="payout-text">Hash your payout details here (optional)</label>
      <textarea
        id="payout-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="For example: your bank account number and name, exactly as you will give them to the issuer"
        spellCheck={false}
        autoComplete="off"
      />
      <div className="small muted" style={{ marginTop: 6 }}>
        Computed in your browser. Nothing is sent or stored. Keep the exact text: the issuer will hash what you give
        them and compare it with the hash on chain. Spaces and line breaks count.
      </div>
      {hash && (
        <div className="row small" style={{ marginTop: 8, gap: 8 }} aria-live="polite">
          <span>SHA-256:</span>
          <code className="mono" style={{ overflowWrap: "anywhere" }}>{hash}</code>
          <CopyButton value={hash} label="payout hash" />
        </div>
      )}
    </div>
  );
}
