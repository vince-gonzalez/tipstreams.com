# Examples

Copy-paste integrations for `<tip-stream>`. Every snippet uses **placeholder** addresses — replace them with your own before shipping. Crypto is irreversible: double-check every address.

| File | For |
|------|-----|
| [`plain-html.html`](./plain-html.html) | Any website — two lines, no build step |
| [`with-alerts.html`](./with-alerts.html) | Adding the optional live "tip received" overlay (`tip-alert.js`) |
| [`react.jsx`](./react.jsx) | React / Next.js apps |
| [`wordpress.md`](./wordpress.md) | WordPress (block or shortcode) |
| [`obs.md`](./obs.md) | OBS / streaming browser source |

## The 10-second version

```html
<script src="https://tipstreams.com/widget/tip-stream.js"></script>
<tip-stream name="@you" accent="#f7931a" theme="dark">
  <script type="application/json">
  { "heading": "Tip me",
    "methods": [
      { "type": "bitcoin", "address": "YOUR_BTC_ADDRESS" },
      { "type": "cashapp", "handle": "$yourtag" } ] }
  </script>
</tip-stream>
```

Full attribute + method reference is in the [main README](../README.md).
