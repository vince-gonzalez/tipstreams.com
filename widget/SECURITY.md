# Security & Trust

`<tip-stream>` is designed so you don't have to trust us — you can verify it. It handles no money, no keys, and makes no network requests.

## What the widget does NOT do

- **Never receives, holds, routes, or transmits funds.** It is not a payment processor or custodian.
- **Never handles private keys, seed phrases, or credentials.** It has no field to enter one and no code to read one.
- **Never makes a network request.** No `fetch`, no `XMLHttpRequest`, no WebSocket, no beacon, no analytics, no cookies, no `localStorage` tracking. The QR and deep links are built entirely in your browser.
- **Never requires an account.**

## What it actually does

It reads the configuration **you** supply (your own wallet addresses and payment handles), constructs standard deep links from them — [BIP-21](https://en.bitcoin.it/wiki/BIP_0021) URIs for crypto, `paypal.me` / `cash.app` / `venmo.com` / `ko-fi.com` links for fiat — and renders a scannable QR code for the selected one. Scanning opens the supporter's own wallet or app, pointed at the destination you provided.

## Verify it yourself (2 minutes)

1. **Read the source.** It's one readable file, `tip-stream.js` (~32 KB), MIT-licensed, unminified source in `component.part.js`. No obfuscation.
2. **Watch the network.** Open your browser DevTools → Network tab, load a page with the widget, click through every method. You will see **zero requests** originate from the component.
3. **Diff the QR.** The encoded string is exactly the deep link you'd expect for the address you passed — nothing appended, nothing phoned home.

## Your responsibilities as an embedder

- **You supply your own addresses.** Verify them before publishing — **crypto transactions are irreversible**; a wrong address means unrecoverable funds.
- **Serve over HTTPS.**
- **Pin integrity if loading from a CDN.** jsDelivr and unpkg provide Subresource Integrity (SRI) hashes; use them:
  ```html
  <script src="https://cdn.jsdelivr.net/npm/@f-keys/tip-widget"
          integrity="sha384-…" crossorigin="anonymous"></script>
  ```

## Reporting a vulnerability

Please open a **private GitHub security advisory** on the repository (preferred), or email the address listed on [f-keys.com](https://f-keys.com). We aim to respond within a few days. Please do not open a public issue for an undisclosed vulnerability.

## Supported versions

The latest `0.1.x` release receives fixes. Pin a version in production and review the [CHANGELOG](./CHANGELOG.md) before upgrading.
