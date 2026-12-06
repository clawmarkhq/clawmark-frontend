/**
 * Where the backend lives. The server side (public pages) reads
 * CLAWMARK_API_URL; the browser (console) reads NEXT_PUBLIC_API_URL.
 */
export const SERVER_API_URL = process.env.CLAWMARK_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4330";
export const BROWSER_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4330";
export const NETWORK = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? "testnet";

export const REPOS = {
  contracts: "https://github.com/clawmarkhq/clawmark-contracts",
  backend: "https://github.com/clawmarkhq/clawmark-backend",
  frontend: "https://github.com/clawmarkhq/clawmark-frontend",
};
