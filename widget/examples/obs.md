# OBS / streaming

Put a live, scannable tip QR on your stream in about two minutes.

## 1) Make a tiny page

Save this as `tip-overlay.html` anywhere on your machine (put your real destinations in):

```html
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<!-- transparent background so it floats over your scene -->
<body style="margin:0;background:transparent;display:grid;place-items:center;">
  <script src="https://tipstreams.com/widget/tip-stream.js"></script>
  <tip-stream name="@yourchannel" accent="#f7931a" theme="dark">
    <script type="application/json">
    { "heading": "Tip me",
      "methods": [
        { "type": "bitcoin", "address": "YOUR_BTC_ADDRESS" },
        { "type": "cashapp", "handle": "$yourtag" } ] }
    </script>
  </tip-stream>
</body>
</html>
```

## 2) Add it to OBS

1. **Sources → + → Browser**.
2. Check **Local file** and pick `tip-overlay.html` (or use a hosted URL).
3. Set Width/Height to ~360×480, tick **Shutdown source when not visible** off so it stays warm.
4. Position it in a corner of your scene.

The card background is solid for scannability, but the page around it is transparent, so only the widget shows.

## 3) Optional: on-screen alert when a BTC tip lands

Add the alert add-on and a watcher to the same page (see [`with-alerts.html`](./with-alerts.html)). This one makes network calls to a public block explorer you choose — it is opt-in and never touches an F-Keys server.

```html
<script src="https://tipstreams.com/widget/tip-alert.js"></script>
<script>
  TipAlert.watch({ chain: "bitcoin", address: "YOUR_BTC_ADDRESS", name: "@yourchannel", accent: "#f7931a" });
</script>
```

> Note: `watch()` is experimental (v0.1). Test it live with your real address before relying on it on stream — see the verification steps in `with-alerts.html`.
