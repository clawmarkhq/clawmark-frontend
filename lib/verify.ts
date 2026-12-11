/**
 * Evidence pack verification in the browser, with the same rules as
 * clawmark-backend/src/evidence.ts:
 *
 *   hash      = SHA-256( canonical JSON of the pack without `signature` )
 *   signature = Ed25519 over the 32 hash bytes, by the signer's Stellar key
 *
 * Uses only Web Crypto, so nothing is sent anywhere.
 */

/** Object keys sorted at every level, no whitespace, undefined dropped. */
export function canonicalJson(v: unknown): string {
  if (v === undefined) return "null"; // same as JSON.stringify inside an array
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(v as Record<string, unknown>)
    .filter(([, val]) => val !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, val]) => `${JSON.stringify(k)}:${canonicalJson(val)}`).join(",")}}`;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Decode(s: string): Uint8Array {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of s) {
    const idx = BASE32.indexOf(ch);
    if (idx < 0) throw new Error("not base32");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/** CRC16-XModem, the checksum inside Stellar strkeys. */
function crc16(bytes: Uint8Array): number {
  let crc = 0;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc;
}

/**
 * True for a well-formed Stellar account (G...) or contract (C...) address,
 * checksum included. The checksum catches a mistyped or truncated address
 * before anything is filed against it.
 */
export function isStellarAddress(address: string): boolean {
  try {
    // 35 bytes encode to exactly 56 characters; the length check also stops
    // extra trailing characters, which decoding would silently drop.
    if (address.length !== 56) return false;
    const raw = base32Decode(address);
    if (raw.length !== 35) return false;
    if (raw[0] !== 6 << 3 && raw[0] !== 2 << 3) return false; // G and C version bytes
    return crc16(raw.slice(0, 33)) === (raw[33] | (raw[34] << 8));
  } catch {
    return false;
  }
}

/** G... address to the raw 32-byte Ed25519 public key. */
export function decodeAccountId(address: string): Uint8Array<ArrayBuffer> {
  if (address.length !== 56) throw new Error("not a G... account address");
  const raw = base32Decode(address);
  if (raw.length !== 35 || raw[0] !== 6 << 3) throw new Error("not a G... account address");
  const payload = raw.slice(0, 33);
  const checksum = raw[33] | (raw[34] << 8);
  if (crc16(payload) !== checksum) throw new Error("address checksum does not match");
  return new Uint8Array(raw.slice(1, 33));
}

export interface VerifyResult {
  computedHash: string;
  hashMatches: boolean;
  signatureValid: boolean | null;
  error?: string;
}

export async function verifyPack(pack: Record<string, unknown>): Promise<VerifyResult> {
  const { signature, ...unsigned } = pack as { signature?: { signer: string; hash: string; value: string } };
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalJson(unsigned))));
  const computedHash = toHex(digest);
  if (!signature) return { computedHash, hashMatches: false, signatureValid: null, error: "The pack is not signed." };
  const hashMatches = signature.hash === computedHash;
  try {
    const key = await crypto.subtle.importKey("raw", decodeAccountId(signature.signer), { name: "Ed25519" }, false, ["verify"]);
    const sig = Uint8Array.from(atob(signature.value), (c) => c.charCodeAt(0)) as Uint8Array<ArrayBuffer>;
    const signatureValid = await crypto.subtle.verify({ name: "Ed25519" }, key, sig, fromHex(computedHash));
    return { computedHash, hashMatches, signatureValid };
  } catch (err) {
    return { computedHash, hashMatches, signatureValid: null, error: `This browser could not check the signature: ${(err as Error).message}` };
  }
}
