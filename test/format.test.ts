import { describe, expect, it } from "vitest";
import { addressUrl, bpsToPercent, dateTime, duration, explorerUrl, formatAmount, isHttpUrl, percent, relTime, short, toBaseUnits } from "@/lib/format";

describe("formatAmount", () => {
  it("shows base units as tokens and trims trailing zeros", () => {
    expect(formatAmount("10000000")).toBe("1");
    expect(formatAmount("12345000")).toBe("1.2345");
    expect(formatAmount("1")).toBe("0.0000001");
    expect(formatAmount("0")).toBe("0");
  });
  it("groups thousands and keeps the sign", () => {
    expect(formatAmount("12345678900000")).toBe("1,234,567.89");
    expect(formatAmount("-15000000")).toBe("-1.5");
  });
  it("copes with amounts beyond Number precision", () => {
    expect(formatAmount("123456789012345678901234567890")).toBe("12,345,678,901,234,567,890,123.456789");
  });
  it("shows a dash for missing values and honours other decimals", () => {
    expect(formatAmount(null)).toBe("—");
    expect(formatAmount(undefined)).toBe("—");
    expect(formatAmount("")).toBe("—");
    expect(formatAmount("1234", 2)).toBe("12.34");
  });
});

describe("duration", () => {
  it("picks the largest sensible units", () => {
    expect(duration(45)).toBe("45s");
    expect(duration(218)).toBe("3m 38s");
    expect(duration(120)).toBe("2m");
    expect(duration(14400)).toBe("4h");
    expect(duration(5400)).toBe("1h 30m");
    expect(duration(86400)).toBe("1d");
    expect(duration(93600)).toBe("1d 2h");
  });
  it("accepts strings, as the API sends them, and shows a dash for nothing", () => {
    expect(duration("215")).toBe("3m 35s");
    expect(duration(null)).toBe("—");
    expect(duration("abc")).toBe("—");
  });
});

describe("relTime", () => {
  const now = Date.parse("2026-12-09T12:00:00Z");
  it("says how long ago or how far ahead", () => {
    expect(relTime("2026-12-09T11:59:30Z", now)).toBe("30s ago");
    expect(relTime("2026-12-09T11:45:00Z", now)).toBe("15 min ago");
    expect(relTime("2026-12-09T15:00:00Z", now)).toBe("in 3 h");
    expect(relTime("2026-12-11T12:00:00Z", now)).toBe("in 2 d");
    expect(relTime(null, now)).toBe("—");
  });
});

describe("dateTime, percent, short", () => {
  it("formats in UTC", () => {
    expect(dateTime("2026-12-06T04:18:33Z")).toBe("6 Dec 2026, 04:18 UTC");
    expect(dateTime(null)).toBe("—");
  });
  it("formats rates", () => {
    expect(percent(1)).toBe("100%");
    expect(percent(0.9567)).toBe("95.7%");
    expect(percent(null)).toBe("—");
  });
  it("shortens long values only", () => {
    expect(short("GDLTMYBU2VYL6XYYJOSXHYVQ43F4GJVEGUF7U6QRPFOIUZPRZAADKK63")).toBe("GDLTMY…ADKK63");
    expect(short("abc")).toBe("abc");
    expect(short(null)).toBe("—");
  });
});

describe("explorer links", () => {
  it("builds testnet links by kind", () => {
    expect(explorerUrl("tx", "abc")).toBe("https://stellar.expert/explorer/testnet/tx/abc");
    expect(addressUrl("GABC")).toBe("https://stellar.expert/explorer/testnet/account/GABC");
    expect(addressUrl("CABC")).toBe("https://stellar.expert/explorer/testnet/contract/CABC");
  });
});

describe("toBaseUnits", () => {
  it("turns a typed amount into base units", () => {
    expect(toBaseUnits("1")).toBe("10000000");
    expect(toBaseUnits("12.5")).toBe("125000000");
    expect(toBaseUnits("0.0000001")).toBe("1");
    expect(toBaseUnits("  3.25 ")).toBe("32500000");
  });
  it("handles amounts larger than a double can hold", () => {
    expect(toBaseUnits("123456789012345678.1234567")).toBe("1234567890123456781234567");
  });
  it("refuses more precision than the token has, rather than rounding", () => {
    expect(toBaseUnits("0.00000001")).toBeNull();
    expect(toBaseUnits("1.5", 0)).toBeNull();
    expect(toBaseUnits("1.5", 2)).toBe("150");
  });
  it("refuses anything that is not a plain non-negative number", () => {
    for (const bad of ["", " ", "-1", "+1", "1e3", "1,000", "1.", ".5", "abc", "1.2.3", "0x10"]) {
      expect(toBaseUnits(bad), bad).toBeNull();
    }
  });
  it("is the inverse of formatAmount", () => {
    for (const base of ["1", "10000000", "12345000", "999999999999999999"]) {
      expect(toBaseUnits(formatAmount(base).replaceAll(",", ""))).toBe(base);
    }
  });
});

describe("bpsToPercent", () => {
  it("shows basis points as a percentage with two decimals", () => {
    expect(bpsToPercent(0)).toBe("0.00%");
    expect(bpsToPercent(10)).toBe("0.10%");
    expect(bpsToPercent(25)).toBe("0.25%");
    expect(bpsToPercent(150)).toBe("1.50%");
    expect(bpsToPercent(10_000)).toBe("100.00%");
  });
});

describe("isHttpUrl", () => {
  it("accepts http and https URLs, with paths and ports", () => {
    expect(isHttpUrl("https://example.com/clawmark")).toBe(true);
    expect(isHttpUrl("http://127.0.0.1:4330/hook?x=1")).toBe(true);
    expect(isHttpUrl("  https://example.com  ")).toBe(true);
  });
  it("refuses other schemes, bare hosts and half-typed URLs", () => {
    for (const bad of ["", "example.com", "ftp://example.com", "javascript:alert(1)", "https://", "http:/example.com", "https:// spaced.com"]) {
      expect(isHttpUrl(bad), bad).toBe(false);
    }
  });
});
