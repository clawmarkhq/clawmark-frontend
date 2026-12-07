"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Marks } from "./Marks";

const NAV = [
  { href: "/redemptions", label: "Redemption times" },
  { href: "/redeem", label: "How to redeem" },
  { href: "/evidence", label: "Control evidence" },
  { href: "/#how", label: "How it works" },
];

export function SiteHeader({ end }: { end?: ReactNode }) {
  const path = usePathname();
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="Clawmark home">
          <Marks />
          <span>Clawmark</span>
        </Link>
        <nav className="nav">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={path.startsWith(n.href) && !n.href.includes("#") ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="header-end">
          {end ?? (
            <Link href="/console" className="btn sm">
              Issuer console
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
