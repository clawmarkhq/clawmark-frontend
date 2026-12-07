/** Shown while a public page waits for the backend. */
export default function Loading() {
  return (
    <div className="wrap" style={{ padding: "72px 28px" }}>
      <div className="eyebrow">Reading from the chain…</div>
      <div style={{ height: 14, width: 280, background: "var(--paper-2)", borderRadius: 4, marginTop: 18 }} />
      <div style={{ height: 14, width: 420, background: "var(--paper-2)", borderRadius: 4, marginTop: 10 }} />
    </div>
  );
}
