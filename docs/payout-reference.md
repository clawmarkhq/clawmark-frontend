# Payout reference

A redemption request carries a `payout_ref`: the SHA-256 hash of the holder's payout details. The details themselves (a bank account, a name) never go on chain. The issuer receives them from the holder off chain, hashes them the same way and compares the result with the hash in the request.

## Make the hash

On the [redeem page](../app/(public)/redeem/page.tsx), type the details into the box. The page computes the hash in your browser with Web Crypto and shows it with a copy button. Nothing is sent to a server and nothing is stored.

The same value from a terminal:

```sh
printf '%s' "IBAN GB82WEST12345698765432 / Ada Lovelace" | shasum -a 256
# 8305d860606d69d2067766ebec4f84b6b2e00b92aa2d45782da5cfa78994fe72
```

Use `printf '%s'`, not `echo`, which adds a newline and so changes the hash.

## What counts

The text is hashed exactly as typed, as UTF-8. No trimming, no case change, no normalisation. A trailing space or a different line break gives a different hash. So keep the exact text you hashed, and give the issuer that same text.

`test/hash.test.ts` checks the helper against `shasum` for an empty text, ASCII, non-ASCII text and a trailing-space case.

## What it does not do

The contract does not check `payout_ref`. It stores whatever 32 bytes the holder passes. The hash proves, later, which details the holder meant. It does not prove that the details are correct or that the payment was made.
