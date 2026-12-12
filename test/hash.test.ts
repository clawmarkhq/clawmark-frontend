import { describe, expect, it } from "vitest";
import { sha256Hex } from "@/lib/hash";

// Expected values were produced with `printf '%s' "<text>" | shasum -a 256`.
describe("sha256Hex", () => {
  it("matches shasum for the empty text and a short one", async () => {
    expect(await sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("matches shasum for payout details", async () => {
    expect(await sha256Hex("IBAN GB82WEST12345698765432 / Ada Lovelace")).toBe(
      "8305d860606d69d2067766ebec4f84b6b2e00b92aa2d45782da5cfa78994fe72",
    );
  });
  it("hashes non-ASCII text as UTF-8", async () => {
    expect(await sha256Hex("café ✓")).toBe("3c15bbb0672ec7f843be05677dce1b0c2fb7e64a16618e498decbbdf3b6cd6e2");
  });
  it("does not trim: a trailing space is a different payout reference", async () => {
    expect(await sha256Hex("abc ")).not.toBe(await sha256Hex("abc"));
  });
  it("always returns 64 lowercase hex characters", async () => {
    expect(await sha256Hex("x")).toMatch(/^[0-9a-f]{64}$/);
  });
});
