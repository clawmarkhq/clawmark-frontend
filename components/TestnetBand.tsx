import { NETWORK } from "@/lib/config";

/** Shown on every page while Clawmark runs on testnet. */
export function TestnetBand() {
  if (NETWORK !== "testnet") return null;
  return (
    <div className="band" role="note">
      <b>TESTNET</b> · CMUSD and CMFUND are test assets with no value · settlement references are test references and no money moves
    </div>
  );
}
