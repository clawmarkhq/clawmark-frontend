import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Instrument_Serif } from "next/font/google";
import { TestnetBand } from "@/components/TestnetBand";
import "./globals.css";

const display = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-display" });
const sans = IBM_Plex_Sans({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: { default: "Clawmark: issuer control and redemption desk on Stellar", template: "%s · Clawmark" },
  description:
    "Open-source issuer control and redemption desk for regulated assets on Stellar: on-chain control tests with signed evidence, issuer monitoring, maker-checker mint and burn, and a redemption queue with public timings.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <TestnetBand />
        {children}
      </body>
    </html>
  );
}
