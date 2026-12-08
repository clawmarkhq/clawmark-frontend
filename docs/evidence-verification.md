# How the evidence check works

Every page under `/evidence/<hash>` re-checks the evidence pack in your browser. Nothing is sent anywhere: the check uses the browser's built-in Web Crypto and only the pack the page already loaded. The code is [lib/verify.ts](../lib/verify.ts), and it follows the rules in clawmark-backend's `src/evidence.ts`.

## What it does

1. **Takes the pack without its `signature` field.** That is the part that was signed.
2. **Writes it as canonical JSON.** Object keys are sorted at every level, there is no whitespace, and `undefined` values are dropped. Two programs that canonicalize the same data get the same bytes.
3. **Hashes it with SHA-256** and compares the result with two values: the hash in the page address, and the hash stored inside the pack's signature block.
4. **Decodes the signer's Stellar address** (a `G...` string: base32, a version byte, 32 key bytes and a CRC16 checksum) into the raw 32-byte Ed25519 public key. A bad checksum fails here.
5. **Verifies the Ed25519 signature** over the 32 hash bytes.

The panel at the top of the page is green only if every step passes.

## What a green result proves

- The pack you are reading is byte-for-byte the one that was hashed. Change one step, one timestamp or one transaction hash and the hash changes.
- The pack was signed by the private key of the address shown as the signer.
- The hash in the page address is the hash of this content, so a link to `/evidence/<hash>` cannot be pointed at different content.

## What it does not prove

**It does not prove the signer is the right party.** Anyone can generate a key, build a pack and sign it; it will show green. To trust a pack:

1. Compare the signer with the attester address the issuer publishes (for the testnet deployment, the attester in [clawmark-contracts](https://github.com/clawmarkhq/clawmark-contracts)).
2. Check that the hash was anchored on chain: the page links the `attach_evidence` transaction. The control registry accepts that call only from the run's attester and only once, so the on-chain record ties the hash to the run and its attester.

**It does not prove the transactions happened as the pack says.** The pack lists transaction hashes and ledgers. Follow the explorer links, or run `npm run evidence:verify -- <file or URL>` in clawmark-backend, which looks each one up on the network and checks it succeeded or failed the way the pack says. RPC nodes keep only a limited history, so older transactions need a block explorer.

**It does not prove the pack's wording is true.** The registry records what the freeze, unfreeze and seize calls did, atomically on chain. The descriptions in the pack are the attester's statement.

## If it says "could not check the signature"

Ed25519 in Web Crypto is available in recent browsers but not all. The page then still shows the hash comparison and says it could not check the signature. Use `evidence:verify` in clawmark-backend instead, or a current version of Chrome, Firefox or Safari.
