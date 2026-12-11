import { describe, expect, it } from "vitest";
import { canonicalJson, decodeAccountId, isStellarAddress, verifyPack } from "@/lib/verify";
import cmfund from "./fixtures/cmfund-pack.json";
import cmusd from "./fixtures/cmusd-pack.json";

// Two evidence packs produced and signed by clawmark-backend on testnet.
const packs = [
  { name: "CMUSD", pack: cmusd, hash: "e16e24b633b2348721d01e9cc2c4ed28ca9fb16c8e6117546ae9a578be2c582b" },
  { name: "CMFUND", pack: cmfund, hash: "6a277b35aa47b01062af1911987e10874e2a939eb979e0d46824333228556ef7" },
];
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe("real signed packs", () => {
  for (const { name, pack, hash } of packs) {
    it(`${name}: the hash matches the published file name and the signature is valid`, async () => {
      const r = await verifyPack(clone(pack));
      expect(r.computedHash).toBe(hash);
      expect(r.hashMatches).toBe(true);
      expect(r.signatureValid).toBe(true);
    });

    it(`${name}: changing any step breaks both the hash and the signature`, async () => {
      const bad = clone(pack);
      bad.steps[0].passed = !bad.steps[0].passed;
      const r = await verifyPack(bad);
      expect(r.hashMatches).toBe(false);
      expect(r.signatureValid).toBe(false);
    });

    it(`${name}: changing a transaction hash is caught`, async () => {
      const bad = clone(pack);
      bad.steps[1].tx_hash = "0".repeat(64);
      expect((await verifyPack(bad)).hashMatches).toBe(false);
    });

    it(`${name}: key order in the file does not matter`, async () => {
      const shuffled = Object.fromEntries(Object.entries(clone(pack)).reverse());
      const r = await verifyPack(shuffled);
      expect(r.hashMatches && r.signatureValid).toBe(true);
    });
  }

  it("a signature claimed by a different signer does not verify", async () => {
    const forged = clone(cmusd);
    // The other pack's signer is the same attester, so use a different valid address.
    forged.signature.signer = "GDLTMYBU2VYL6XYYJOSXHYVQ43F4GJVEGUF7U6QRPFOIUZPRZAADKK63";
    const r = await verifyPack(forged);
    expect(r.hashMatches).toBe(true); // the content is untouched...
    expect(r.signatureValid).toBe(false); // ...but that key did not sign it
  });

  it("a signature copied from another pack does not verify", async () => {
    const mixed = clone(cmusd);
    mixed.signature = clone(cmfund.signature);
    const r = await verifyPack(mixed);
    expect(r.hashMatches).toBe(false);
    expect(r.signatureValid).toBe(false);
  });

  it("an unsigned pack is reported as unsigned", async () => {
    const { signature: _drop, ...unsigned } = clone(cmusd);
    const r = await verifyPack(unsigned);
    expect(r.signatureValid).toBeNull();
    expect(r.error).toMatch(/not signed/);
  });

  it("a malformed signer address is reported, not thrown", async () => {
    const bad = clone(cmusd);
    bad.signature.signer = "GNOTANADDRESS";
    const r = await verifyPack(bad);
    expect(r.signatureValid).toBeNull();
    expect(r.error).toBeTruthy();
  });
});

describe("decodeAccountId", () => {
  const good = "GAFUSCZPMRSSTB2ZCZY3WMCV75XFHZONB7O43SNXM5THO7MY32R3WG4R";

  it("returns the 32 raw key bytes of a valid G address", () => {
    expect(decodeAccountId(good)).toHaveLength(32);
  });
  it("rejects a corrupted checksum", () => {
    const last = good.endsWith("A") ? "B" : "A";
    expect(() => decodeAccountId(good.slice(0, -1) + last)).toThrow(/checksum/);
  });
  it("rejects trailing characters that decoding would otherwise drop", () => {
    expect(() => decodeAccountId(good + "A")).toThrow();
    expect(() => decodeAccountId(good.slice(0, -1))).toThrow();
  });
  it("rejects a contract address and other junk", () => {
    expect(() => decodeAccountId("CAI2L5F4CTKGRNBUNIKIUOU4YESGRRR7RILVIE4YXVKLR3AQAQ3ZJZOI")).toThrow();
    expect(() => decodeAccountId("not base32 !")).toThrow();
    expect(() => decodeAccountId("")).toThrow();
  });
});

describe("canonicalJson", () => {
  it("sorts keys at every level and drops undefined", () => {
    expect(canonicalJson({ b: 1, a: { d: [3, { z: 1, y: 2 }], c: undefined } })).toBe('{"a":{"d":[3,{"y":2,"z":1}]},"b":1}');
  });
  it("writes an undefined array item as null, like the backend and JSON.stringify", () => {
    expect(canonicalJson({ a: [undefined, 1] })).toBe('{"a":[null,1]}');
    expect(canonicalJson({ a: [undefined, 1] })).toBe(JSON.stringify({ a: [undefined, 1] }));
  });
  it("keeps null, booleans, strings and numbers as JSON does", () => {
    expect(canonicalJson({ n: null, t: true, s: 'a"b', x: 1.5 })).toBe('{"n":null,"s":"a\\"b","t":true,"x":1.5}');
  });
});

describe("isStellarAddress", () => {
  const account = "GAFUSCZPMRSSTB2ZCZY3WMCV75XFHZONB7O43SNXM5THO7MY32R3WG4R";
  const contract = "CAI2L5F4CTKGRNBUNIKIUOU4YESGRRR7RILVIE4YXVKLR3AQAQ3ZJZOI";

  it("accepts real account and contract addresses", () => {
    expect(isStellarAddress(account)).toBe(true);
    expect(isStellarAddress(contract)).toBe(true);
  });
  it("catches a single mistyped character through the checksum", () => {
    // The old check was only "G or C then 55 base32 characters", which this passes.
    const typo = account.slice(0, 20) + (account[20] === "A" ? "B" : "A") + account.slice(21);
    expect(/^[GC][A-Z2-7]{55}$/.test(typo)).toBe(true);
    expect(isStellarAddress(typo)).toBe(false);
  });
  it("refuses truncated, padded, lowercase and other-type keys", () => {
    expect(isStellarAddress(account.slice(0, -1))).toBe(false);
    expect(isStellarAddress(account + "A")).toBe(false);
    expect(isStellarAddress(account.toLowerCase())).toBe(false);
    expect(isStellarAddress("")).toBe(false);
    // A secret key (S...) has a valid checksum but is not an address.
    expect(isStellarAddress("SAFUSCZPMRSSTB2ZCZY3WMCV75XFHZONB7O43SNXM5THO7MY32R3WG4R")).toBe(false);
  });
});
