# Changelog

All notable changes to `@f-keys/tip-widget` are documented here. This project follows [Semantic Versioning](https://semver.org).

## [0.1.3] — 2026-08-13

### Added
- `custom-elements.json` (Custom Elements Manifest) describing `<tip-stream>`'s attributes and the `tip-select` event, plus a `customElements` field in `package.json`. Lets catalogs (e.g. webcomponents.org) and editors render a real API page. No runtime changes.

## [0.1.2] — 2026-07-16

### Fixed
- **Parse-order race.** `<tip-stream>` now renders correctly even when its `<script src>` is loaded *before* the element (e.g. in `<head>`). Upgrading mid-parse could previously run before the inline JSON config child existed, erroring with "no valid payment methods." It now waits for the config via `MutationObserver` with a `DOMContentLoaded` fallback — so the "paste the script anywhere" promise actually holds. Verified in-browser under script-before-element ordering.

### Added
- Optional `tip-alert.js` add-on: on-screen "tip received" overlay (`TipAlert.notify` / `.test`) and an experimental public-explorer watcher (`TipAlert.watch`). Opt-in and separate — the core widget still makes zero network calls.
- `examples/` folder: plain HTML, React, WordPress, OBS, and a live-alert demo.

## [0.1.1] — 2026-07-16

### Added
- README status badges (npm version, license, size, zero-dependencies, zero-network).
- `SECURITY.md` — trust model and a 2-minute self-verification guide (no funds, no keys, no network calls).
- `CHANGELOG.md`.
- `publishConfig.access: public`.

### Changed
- Packaging polish only. No runtime code changes; `<tip-stream>` behavior is identical to 0.1.0.

## [0.1.0] — 2026-07-16

### Added
- Initial release of the `<tip-stream>` web component.
- Multi-method tip QR: crypto via BIP-21 (bitcoin, ethereum, litecoin, dogecoin, bitcoincash, monero, solana) + fiat links (PayPal, Cash App, Venmo, Ko-fi, custom).
- Shadow-DOM encapsulation, `theme` (dark/light) and `accent` theming, inline JSON config.
- Client-side SVG QR rendering, copy-URI, and a `tip-select` event.
- Zero runtime dependencies; bundled MIT QR encoder (© Kazuhiko Arase).
