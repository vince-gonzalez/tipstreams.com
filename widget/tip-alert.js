/* ============================================================
// tip-alert.js — OPTIONAL live "tip received" overlay for <tip-stream>
// Author: Vince Gonzalez | © 2026 F-Keys | www.f-keys.com
// Project: TipStreams (a flagship project of F-Keys)
// File: tip-alert.js  |  Version: 0.1.0-experimental
// ------------------------------------------------------------
// This is an ADD-ON. The core <tip-stream> widget stays pure and
// makes ZERO network calls. Load this file ONLY if you want an
// on-screen alert when a tip lands — it is opt-in and separate so
// the base widget never grows or phones home.
//
// Two independent parts:
//   1) TipAlert.notify(detail)  -> renders an alert overlay (no network)
//      TipAlert.test()          -> fires a demo alert (no network)
//   2) TipAlert.watch(opts)     -> EXPERIMENTAL: polls a PUBLIC block
//      explorer (NOT an F-Keys server) for incoming crypto and fires
//      an alert. This part makes network calls to the explorer YOU
//      choose. No custody, no keys, still no backend of ours.
// ============================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.TipAlert) return;

  // ---- isolated overlay layer (shadow DOM so host CSS can't touch it) ----
  var layer = null;
  function ensureLayer() {
    if (layer) return layer;
    var host = document.createElement("div");
    host.setAttribute("data-tip-alert", "");
    host.style.cssText = "position:fixed;top:16px;right:16px;z-index:2147483647;pointer-events:none;";
    (document.body || document.documentElement).appendChild(host);
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var style = document.createElement("style");
    style.textContent =
      ".card{--ac:#f7931a;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
      "min-width:220px;max-width:320px;margin-bottom:10px;padding:12px 14px;border-radius:14px;" +
      "background:#0f1319;color:#f0f4f8;border:1px solid #232a33;border-left:4px solid var(--ac);" +
      "box-shadow:0 10px 34px rgba(0,0,0,.4);opacity:0;transform:translateX(24px);" +
      "transition:opacity .28s ease,transform .28s ease;}" +
      ".card.light{background:#fff;color:#12161c;border-color:#e6e9ee;}" +
      ".card.in{opacity:1;transform:translateX(0);}" +
      ".row{display:flex;align-items:center;gap:10px;}" +
      ".dot{flex:none;width:30px;height:30px;border-radius:50%;background:var(--ac);" +
      "display:flex;align-items:center;justify-content:center;font-size:16px;}" +
      ".txt{min-width:0;}" +
      ".t{font-weight:700;font-size:13px;line-height:1.25;}" +
      ".s{font-size:12px;opacity:.72;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}";
    root.appendChild(style);
    layer = { host: host, root: root };
    return layer;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // Render one alert. detail: {name, amount, method, message, accent, theme, ttl}
  function notify(detail) {
    detail = detail || {};
    var L = ensureLayer();
    var card = document.createElement("div");
    card.className = "card" + (detail.theme === "light" ? " light" : "");
    if (detail.accent) card.style.setProperty("--ac", detail.accent);
    var who = detail.name ? esc(detail.name) : "Someone";
    var amt = detail.amount ? esc(detail.amount) : "";
    var sub = detail.message ? esc(detail.message) :
      (amt ? amt + (detail.method ? " · " + esc(detail.method) : "") : "sent a tip");
    card.innerHTML =
      '<div class="row"><div class="dot">❤</div>' +
      '<div class="txt"><div class="t">' + who + " tipped" + (amt ? " " + amt : "") + "</div>" +
      '<div class="s">' + sub + "</div></div></div>";
    L.root.appendChild(card);
    // animate in on next frame
    requestAnimationFrame(function () { requestAnimationFrame(function () { card.classList.add("in"); }); });
    var ttl = typeof detail.ttl === "number" ? detail.ttl : 6000;
    setTimeout(function () {
      card.classList.remove("in");
      setTimeout(function () { if (card.parentNode) card.parentNode.removeChild(card); }, 320);
    }, ttl);
    // let host page react too (sound, confetti, OBS, etc.)
    try {
      window.dispatchEvent(new CustomEvent("tip-received", { detail: detail }));
    } catch (e) {}
    return card;
  }

  // Fire a demo alert so you can see/position it with no crypto involved.
  function test(overrides) {
    var d = { name: "@someone", amount: "0.001 BTC", method: "Bitcoin", message: "Thanks for the stream!" };
    if (overrides) for (var k in overrides) d[k] = overrides[k];
    return notify(d);
  }

  // ---- EXPERIMENTAL watchers (network -> a PUBLIC explorer you choose) ----
  // Each watcher: fn(address, seenSet, onIncoming) -> Promise. It should call
  // onIncoming(txid, amountString) for each NEW inbound tx not already in seen.
  var WATCHERS = {
    // Bitcoin via blockstream.info public API (keyless, CORS-enabled).
    bitcoin: function (address, seen, onIncoming) {
      return fetch("https://blockstream.info/api/address/" + encodeURIComponent(address) + "/txs")
        .then(function (r) { if (!r.ok) throw new Error("explorer " + r.status); return r.json(); })
        .then(function (txs) {
          (txs || []).forEach(function (tx) {
            if (!tx || seen[tx.txid]) return;
            var sats = 0;
            (tx.vout || []).forEach(function (o) {
              if (o && o.scriptpubkey_address === address) sats += (o.value || 0);
            });
            seen[tx.txid] = true;
            if (sats > 0) onIncoming(tx.txid, (sats / 1e8) + " BTC");
          });
        });
    }
  };

  // watch({chain, address, intervalMs, accent, theme, name, onTip}) -> {stop()}
  // On first poll it seeds "seen" with existing txs and alerts ONLY on new ones.
  function watch(opts) {
    opts = opts || {};
    var chain = String(opts.chain || "").toLowerCase();
    var fn = WATCHERS[chain];
    if (!fn) { console.warn("[TipAlert] no watcher for chain:", chain, "(supported:", Object.keys(WATCHERS).join(", ") + ")"); return { stop: function () {} }; }
    if (!opts.address) { console.warn("[TipAlert] watch() needs an address"); return { stop: function () {} }; }
    var seen = {};
    var primed = false;
    var stopped = false;
    var interval = Math.max(15000, opts.intervalMs || 30000); // be polite to public explorers
    function onIncoming(txid, amount) {
      if (!primed) return; // don't alert on pre-existing history
      notify({ name: opts.name || "Someone", amount: amount, method: chain, accent: opts.accent, theme: opts.theme });
      if (typeof opts.onTip === "function") opts.onTip({ txid: txid, amount: amount, chain: chain });
    }
    function tick() {
      if (stopped) return;
      fn(opts.address, seen, onIncoming)
        .catch(function (e) { console.warn("[TipAlert] watch error:", e && e.message); })
        .then(function () { primed = true; });
    }
    tick();
    var id = setInterval(tick, interval);
    return { stop: function () { stopped = true; clearInterval(id); } };
  }

  window.TipAlert = {
    version: "0.1.0-experimental",
    notify: notify,
    test: test,
    watch: watch,
    watchers: WATCHERS  // extend with your own: TipAlert.watchers.ethereum = fn
  };
})();
