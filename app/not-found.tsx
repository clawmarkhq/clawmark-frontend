import Link from "next/link";
import { Marks } from "@/components/Marks";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap">
        <section className="lost">
          <div className="code">
            4<span className="marks"><Marks size={120} stroke={2.4} /></span>4
          </div>
          <div>
            <div className="eyebrow claw">Not found</div>
            <h1 className="serif" style={{ fontSize: 44, lineHeight: 1.05, marginTop: 10 }}>
              Nothing is recorded at this address.
            </h1>
            <p className="muted" style={{ marginTop: 14, maxWidth: 520 }}>
              The page may have moved, or the link is wrong. Redemption times and control evidence are public; the
              console needs a token.
            </p>
            <div className="row" style={{ marginTop: 24 }}>
              <Link href="/" className="btn">Back to the start</Link>
              <Link href="/redemptions" className="btn ghost">Redemption times</Link>
              <Link href="/evidence" className="btn ghost">Control evidence</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
