import { describe, expect, it } from "vitest";
import { withQuery } from "@/lib/query";

describe("withQuery", () => {
  it("returns the path unchanged when there is nothing to add", () => {
    expect(withQuery("/api/events", {})).toBe("/api/events");
    expect(withQuery("/api/events", { source: "", asset: undefined, x: null })).toBe("/api/events");
  });
  it("adds parameters in the order given and skips empty ones", () => {
    expect(withQuery("/api/redemptions", { status: "Requested", asset: "", limit: 50 })).toBe(
      "/api/redemptions?status=Requested&limit=50",
    );
  });
  it("keeps commas readable but encodes everything else", () => {
    expect(withQuery("/r", { status: "Requested,Accepted" })).toBe("/r?status=Requested,Accepted");
    expect(withQuery("/r", { source: "asset:CMUSD & more" })).toBe("/r?source=asset%3ACMUSD%20%26%20more");
  });
  it("continues a query string that already exists", () => {
    expect(withQuery("/r?status=Settled", { limit: 20, before: "00000042" })).toBe("/r?status=Settled&limit=20&before=00000042");
  });
  it("keeps a zero, which is a value and not an empty one", () => {
    expect(withQuery("/r", { before: 0 })).toBe("/r?before=0");
  });
});
