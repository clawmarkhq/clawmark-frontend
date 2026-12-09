# Contributing to clawmark-frontend

Thanks for helping. This is the Clawmark web app: public pages (landing, redemption times, how to redeem, control evidence) and the issuer console. It shows only data from [clawmark-backend](https://github.com/clawmarkhq/clawmark-backend); it has no mock data.

## Setup

Node 22+ and a running clawmark-backend (see its README; it listens on `:4330`).

```bash
npm install
cp .env.example .env.local
npm run dev                # http://localhost:3330
```

For the console, create a user in clawmark-backend with `npm run user:create -- you admin` and paste the token on `/console`.

## Checks

```bash
npm run typecheck
npm test                   # vitest: formatting helpers and the evidence verifier
npm run build
```

CI runs both on every push.

## Picking up an issue

1. Comment on the issue before you start.
2. Branch from `main`. One issue per pull request.
3. Keep the change to what the issue asks; open new issues for anything else.

## What a pull request needs

- **One theme.** Every page, including error and 404 pages, uses [app/globals.css](app/globals.css) and the shared header and footer. Add classes there rather than one-off styles where you can.
- **Real data only.** Read from the backend API. If something is simulated or a test value, label it on the page (see `SimulatedLabel` and the testnet band).
- **Tests.** Logic in `lib/` gets a test in `test/`. The verifier tests use two real signed packs in `test/fixtures/`, copied from clawmark-backend's `evidence/testnet/`; don't edit them, because changing a byte is the point of the tamper tests.
- **Types.** Response shapes live in [lib/types.ts](lib/types.ts). Update them with the backend.
- **Roles.** Hide actions a user's role can't take (`can(...)` in the console), but remember the backend is what enforces them.
- **Next.js 16.** `params` are promises in server pages. When unsure, read the docs bundled in `node_modules/next/dist/docs/`.
- **Screenshots** in the PR for any visible change.

## Never commit

`.env.local`, console tokens or secret keys.

## Security issues

Don't open a public issue for a vulnerability. See [SECURITY.md](SECURITY.md).
