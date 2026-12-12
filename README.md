# clawmark-frontend

The web app for Clawmark, an open-source issuer control and redemption desk for regulated assets on Stellar. Next.js 16 (App Router), React 19, TypeScript. It shows real data from [clawmark-backend](https://github.com/clawmarkhq/clawmark-backend) only; it holds no mock data.

Related repos: [clawmark-contracts](https://github.com/clawmarkhq/clawmark-contracts) (Soroban queue and registry) and [clawmark-backend](https://github.com/clawmarkhq/clawmark-backend) (API, control tests, monitor).

> **Testnet.** CMUSD and CMFUND are test assets with no value. Every page carries a testnet band, and settlement references recorded on testnet are test references: no money moves.

## Pages

| Route | Who | What |
| --- | --- | --- |
| `/` | public | Landing page with live network, asset and test figures |
| `/redemptions` | public | Per asset: median, p90, slowest and on-time rate, published policy, on-chain counters, recently settled |
| `/evidence` | public | Finished control tests |
| `/evidence/<sha256>` | public | One evidence pack: steps, transactions, registry run. Your browser recomputes the pack hash and checks the Ed25519 signature locally (Web Crypto) |
| `/console` | token | Overview of open work and alerts |
| `/console/redemptions` | operator | Queue, filtered by open or closed and by asset; accept, reject, settle |
| `/console/controls` | operator | Start control tests; list runs and evidence |
| `/console/monitor` | any | Issuer snapshots and alerts; acknowledge |
| `/console/approvals` | maker / checker | File and decide mint and burn requests (maker is never the checker); filter by status. The form checks the address checksum and refuses zero or over-precise amounts |
| `/console/webhooks` | admin | Endpoints, event types, delivery log |
| `/console/activity` | any / admin | Indexed chain events, filtered by source and paged newest first; audit log for admins |

The redeem page also hashes payout details in the browser, for the `payout_ref` of a request: [docs/payout-reference.md](docs/payout-reference.md).

How the in-browser evidence check works, and what it does and does not prove: [docs/evidence-verification.md](docs/evidence-verification.md).

Every page, including the 404, uses the one stylesheet in [app/globals.css](app/globals.css).

## Setup

```sh
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3330
npm run build && npm run start
```

Run clawmark-backend first (default `http://localhost:4330`). Its `CORS_ORIGINS` must include this app's origin, because the console calls the backend straight from the browser.

| Variable | Default | Meaning |
| --- | --- | --- |
| `CLAWMARK_API_URL` | `http://localhost:4330` | Backend as seen by the Next.js server (public pages) |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4330` | Backend as seen by the browser (console) |
| `NEXT_PUBLIC_STELLAR_NETWORK` | `testnet` | Explorer links and the testnet band |

## Console sign-in

Create a user in clawmark-backend (`npm run user:create -- <name> <roles>`), then paste the `cmk_…` token on `/console`. The token is kept in this browser's localStorage only if you tick "Keep me signed in", and is sent as a bearer token to the backend. Which buttons appear follows the user's roles, and the backend enforces them again on every request.

## Testnet deployment

| What | Address |
| --- | --- |
| Redemption queue | `CBE6LJIYLTZMVPOKQW2EXFLEKOYHXE3NMPWPCSH6QWYT7YP2MZV6EYTR` |
| Control registry | `CAVG2HPDRPMEVT2VN7U3OAA75SIZWNG3RP723RPR5PWL567XRR6UAXY3` |
| CMUSD (SAC) | `CAI2L5F4CTKGRNBUNIKIUOU4YESGRRR7RILVIE4YXVKLR3AQAQ3ZJZOI` |
| CMUSD issuer | `GDLTMYBU2VYL6XYYJOSXHYVQ43F4GJVEGUF7U6QRPFOIUZPRZAADKK63` |
| CMFUND (OpenZeppelin RWA) | `CACWZ5PLTGCSUHUZTSZ6MC3LUZAF6ZUGX3TP7APKK3XKWFAGZBIUBFSU` |

Full table and deploy scripts: [clawmark-contracts](https://github.com/clawmarkhq/clawmark-contracts).

## License

MIT. See [LICENSE](LICENSE).
