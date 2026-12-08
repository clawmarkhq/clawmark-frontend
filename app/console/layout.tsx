"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ApiError, SessionContext, clearToken, hasRole, loadToken, request, saveToken } from "@/lib/console";
import type { Me, UserRole } from "@/lib/types";

type State = { kind: "loading" } | { kind: "signed-out"; error?: string } | { kind: "signed-in"; me: Me; token: string };

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  const signIn = useCallback(async (token: string, remember: boolean) => {
    try {
      const me = await request<Me>(token, "GET", "/api/me");
      if (remember) saveToken(token);
      setState({ kind: "signed-in", me, token });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) clearToken();
      setState({ kind: "signed-out", error: err instanceof ApiError && err.status === 401 ? "That token was not accepted." : (err as Error).message });
    }
  }, []);

  useEffect(() => {
    const t = loadToken();
    if (t) signIn(t, true);
    else setState({ kind: "signed-out" });
  }, [signIn]);

  const signOut = useCallback(() => {
    clearToken();
    setState({ kind: "signed-out" });
  }, []);

  const session = useMemo(() => {
    if (state.kind !== "signed-in") return null;
    return {
      me: state.me,
      token: state.token,
      call: <T,>(method: string, path: string, body?: unknown) => request<T>(state.token, method, path, body),
      can: (...roles: UserRole[]) => hasRole(state.me, ...roles),
      signOut,
    };
  }, [state, signOut]);

  return (
    <>
      <SiteHeader
        end={
          session ? (
            <span className="user-chip">
              <span>
                <strong>{session.me.user.name}</strong> <span className="muted">· {session.me.user.roles.join(", ")}</span>
              </span>
              <button className="btn sm ghost" onClick={signOut}>Sign out</button>
            </span>
          ) : (
            <Link href="/" className="btn sm ghost">Public site</Link>
          )
        }
      />
      {state.kind === "loading" && <main id="main" className="wrap"><div className="empty" style={{ padding: 80 }}>Opening the console…</div></main>}
      {state.kind === "signed-out" && <SignIn error={state.error} onSubmit={signIn} />}
      {session && (
        <SessionContext.Provider value={session}>
          <ConsoleTabs />
          <main id="main" className="wrap">{children}</main>
        </SessionContext.Provider>
      )}
      <SiteFooter />
    </>
  );
}

function SignIn({ error, onSubmit }: { error?: string; onSubmit: (token: string, remember: boolean) => void }) {
  const [token, setToken] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  return (
    <main id="main" className="wrap">
      <form
        className="signin card"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await onSubmit(token.trim(), remember);
          setBusy(false);
        }}
      >
        <div className="eyebrow claw">Issuer console</div>
        <h1>Sign in</h1>
        <p className="muted small" style={{ marginBottom: 18 }}>
          Paste the console token an administrator created for you with <code>npm run user:create</code> in
          clawmark-backend. Tokens start with <code>cmk_</code>. The backend stores only a hash of it.
        </p>
        <div className="field">
          <label htmlFor="token">Console token</label>
          <input id="token" type="password" autoComplete="off" spellCheck={false} placeholder="cmk_…" value={token} onChange={(e) => setToken(e.target.value)} />
        </div>
        <label className="row small" style={{ marginTop: 12, gap: 8 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Keep me signed in on this device
        </label>
        {error && <div className="notice fail" style={{ marginTop: 14 }}>{error}</div>}
        <button className="btn claw" style={{ marginTop: 18, width: "100%", justifyContent: "center" }} disabled={busy || !/^cmk_[0-9a-f]{48}$/.test(token.trim())}>
          {busy ? "Checking…" : "Open the console"}
        </button>
      </form>
    </main>
  );
}

function ConsoleTabs() {
  const path = usePathname();
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const session = useContext(SessionContext);

  useEffect(() => {
    if (!session) return;
    const load = () =>
      session
        .call<{ counts: Record<string, number> }>("GET", "/api/overview")
        .then((d) => setCounts(d.counts))
        .catch(() => undefined);
    load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, [session]);

  const tabs: { href: string; label: string; count?: number; show?: boolean }[] = [
    { href: "/console", label: "Overview" },
    { href: "/console/redemptions", label: "Redemptions", count: counts?.open_redemptions },
    { href: "/console/controls", label: "Control tests", count: counts?.running_tests },
    { href: "/console/monitor", label: "Monitor & alerts", count: counts?.open_alerts },
    { href: "/console/approvals", label: "Mint & burn", count: counts?.pending_approvals },
    { href: "/console/webhooks", label: "Webhooks", show: session?.can("admin") },
    { href: "/console/activity", label: "Activity" },
  ];
  return (
    <nav className="console-tabs">
      <div className="wrap">
        {tabs
          .filter((t) => t.show !== false)
          .map((t) => {
            const active = t.href === "/console" ? path === "/console" : path.startsWith(t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}>
                {t.label}
                {t.count ? <span className="count">{t.count}</span> : null}
              </Link>
            );
          })}
      </div>
    </nav>
  );
}
