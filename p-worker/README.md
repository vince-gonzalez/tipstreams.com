# tipstreams-p — Cloudflare Worker for `/p/` tip pages

Fixes the tip pages rendering as raw source.

## The problem it solves

`tipstreams.com/p/<handle>` is rendered by the Supabase Edge Function `ts-page`,
which correctly sets `Content-Type: text/html`. But Supabase's shared functions
domain **forces `text/plain` + `X-Content-Type-Options: nosniff`** on every
response (so functions can't host rendered HTML). Browsers then show the page as
raw source. Cloudflare passes that through unchanged.

This Worker runs on `tipstreams.com/p/*`, fetches the same HTML from the edge
function, and re-serves it with the correct `text/html` type — the one layer
where we control the headers. Page markup and data are untouched.

## Deploy

```bash
cd p-worker
npx wrangler login      # once, if not already logged into Cloudflare
npx wrangler deploy
```

That binds the Worker to `tipstreams.com/p/*` (and `www`). The zone must be on
this Cloudflare account (it is — the site is already proxied through Cloudflare).

## Verify

```bash
curl -sI https://tipstreams.com/p/vince-gonzalez | grep -i content-type
# expect: content-type: text/html; charset=utf-8   (not text/plain)
```

Then load the page in a browser — it should render as a styled tip page, not code.

## Notes

- If a Transform Rule / redirect currently rewrites `/p/*` to the Supabase
  function, this Worker supersedes it (Worker routes run before origin). You can
  remove the old rule afterward to keep things tidy; it's harmless either way.
- `test.mjs` is a local smoke test (`node test.mjs`) — it is not deployed;
  wrangler only bundles `src/index.js`.
- To change the page design or add methods, edit the `ts-page` edge function —
  this Worker only fixes the Content-Type, it doesn't render anything itself.
