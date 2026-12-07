import Link from "next/link";
import { REPOS } from "@/lib/config";
import { Marks } from "./Marks";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <div className="brand" style={{ marginBottom: 12 }}>
            <Marks size={22} />
            <span style={{ fontSize: 22 }}>Clawmark</span>
          </div>
          <p style={{ maxWidth: 380 }}>
            Open-source issuer control and redemption desk for regulated assets on Stellar. Testnet MVP, MIT licensed.
            Software, not legal advice.
          </p>
        </div>
        <div>
          <h4>Pages</h4>
          <ul>
            <li><Link href="/redemptions">Redemption times</Link></li>
            <li><Link href="/redeem">How to redeem</Link></li>
            <li><Link href="/evidence">Control evidence</Link></li>
            <li><Link href="/console">Issuer console</Link></li>
          </ul>
        </div>
        <div>
          <h4>Source</h4>
          <ul>
            <li><a href={REPOS.contracts}>clawmark-contracts</a></li>
            <li><a href={REPOS.backend}>clawmark-backend</a></li>
            <li><a href={REPOS.frontend}>clawmark-frontend</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
