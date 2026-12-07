# Security policy

## Status

This app is a **testnet MVP** and has not been audited.

## Reporting a vulnerability

Please report privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Do not open a public issue or pull request for a security problem.

Include what you found, how to reproduce it, and what an attacker could do with it.

## What counts

In scope:

- Cross-site scripting or HTML injection, for example through data read from the chain or the backend
- Leaking a console token (it is kept in `localStorage` only when the user ticks "Keep me signed in")
- The in-browser evidence check reporting "verified" for a pack that was changed or signed by someone else
- Public pages showing private data (cash references, alerts, approvals)

Out of scope: issues that need the backend itself to be compromised, and problems only reachable from a local development setup.

## Related repositories

- [clawmark-contracts](https://github.com/clawmarkhq/clawmark-contracts/security)
- [clawmark-backend](https://github.com/clawmarkhq/clawmark-backend/security)
