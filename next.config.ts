import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Keep `next dev` from writing AGENTS.md into the working tree.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
