/* ============================================================
 * tipstreams-p — Cloudflare Worker for /p/<handle> tip pages
 * ------------------------------------------------------------
 * WHY THIS EXISTS
 * The tip pages are rendered by the Supabase Edge Function `ts-page`,
 * which correctly returns `Content-Type: text/html`. But Supabase's
 * shared functions domain FORCES `text/plain` + `X-Content-Type-Options:
 * nosniff` on every response (anti-HTML-hosting policy), so browsers
 * show the page as raw source. Cloudflare passes that through unchanged.
 *
 * This Worker runs on tipstreams.com/p/*, fetches the same HTML from the
 * edge function, and re-serves it with the correct text/html type (and
 * without nosniff) — the one layer where WE control the headers. The
 * page markup and data are untouched; only the Content-Type is fixed.
 * ============================================================ */

const TS_PAGE = "https://ihclxurachkewtgnrldc.supabase.co/functions/v1/ts-page";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/p\/([^/?#]+)\/?$/);

    // Not a /p/<handle> path → let it continue to the normal origin.
    if (!match) return fetch(request);

    const handle = decodeURIComponent(match[1]).toLowerCase().trim();
    if (!handle) return fetch(request);

    // Only GET renders a page; anything else passes through untouched.
    if (request.method !== "GET") return fetch(request);

    let upstream;
    try {
      upstream = await fetch(`${TS_PAGE}?handle=${encodeURIComponent(handle)}`, {
        headers: { Accept: "text/html" },
        // give the edge function a moment; fall back below on failure
        cf: { cacheTtl: 60, cacheEverything: false },
      });
    } catch (e) {
      return htmlError(handle, "Tip page is temporarily unavailable.");
    }

    const body = await upstream.text();

    // Re-serve with the correct type. We deliberately do NOT copy the
    // upstream's text/plain Content-Type or its nosniff header.
    const headers = new Headers();
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=60");
    headers.set("X-Robots-Tag", "index, follow");

    return new Response(body, { status: upstream.status, headers });
  },
};

function htmlError(handle, message) {
  const html =
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1.0">' +
    "<title>TipStreams</title></head>" +
    '<body style="background:#07090d;color:#f0f4f8;font-family:-apple-system,BlinkMacSystemFont,sans-serif;' +
    'display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;margin:0;">' +
    "<div><div style=\"font-size:15px;margin-bottom:10px;\">" +
    message.replace(/[<>&]/g, "") +
    '</div><a href="https://tipstreams.com" style="color:#f7931a;text-decoration:none;">tipstreams.com &#8594;</a></div>' +
    "</body></html>";
  return new Response(html, {
    status: 502,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
