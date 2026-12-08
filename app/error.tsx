"use client";

/** Shown when a page throws while rendering. Uses the same theme as every page. */
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="wrap" style={{ padding: "80px 28px" }}>
      <div className="eyebrow claw">Something broke</div>
      <h1 className="serif" style={{ fontSize: 44, marginTop: 10 }}>This page could not be drawn.</h1>
      <p className="muted" style={{ margin: "14px 0 24px", maxWidth: 520 }}>{error.message}</p>
      <button className="btn" onClick={reset}>Try again</button>
    </main>
  );
}
