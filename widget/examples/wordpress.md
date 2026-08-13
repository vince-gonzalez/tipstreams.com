# WordPress

Two ways, depending on how much control you want.

## A) Custom HTML block (simplest)

Edit any page/post → add a **Custom HTML** block → paste:

```html
<script src="https://tipstreams.com/widget/tip-stream.js"></script>
<tip-stream name="@you" accent="#f7931a" theme="light">
  <script type="application/json">
  { "heading": "Tip the author",
    "methods": [
      { "type": "bitcoin", "address": "YOUR_BTC_ADDRESS" },
      { "type": "kofi", "label": "Ko-fi", "url": "https://ko-fi.com/you" } ] }
  </script>
</tip-stream>
```

That's it — the block renders the live widget on the front end. (Some security plugins strip `<script>` from post content; if the widget doesn't appear, use option B.)

## B) Shortcode (reusable, plugin-safe)

Add to your theme's `functions.php` (or a code-snippets plugin):

```php
add_action( 'wp_enqueue_scripts', function () {
  wp_enqueue_script(
    'tip-stream',
    'https://tipstreams.com/widget/tip-stream.js',
    array(), '0.1.1', true
  );
} );

// Usage in any post/page:  [tipjar handle="@you" accent="#f7931a"]
add_shortcode( 'tipjar', function ( $atts ) {
  $a = shortcode_atts( array(
    'handle' => '',
    'accent' => '#f7931a',
    'theme'  => 'light',
    'btc'    => 'YOUR_BTC_ADDRESS',
    'kofi'   => 'https://ko-fi.com/you',
  ), $atts );

  $config = wp_json_encode( array(
    'heading' => 'Tip the author',
    'methods' => array(
      array( 'type' => 'bitcoin', 'address' => $a['btc'] ),
      array( 'type' => 'kofi', 'label' => 'Ko-fi', 'url' => $a['kofi'] ),
    ),
  ) );

  return sprintf(
    '<tip-stream name="%s" accent="%s" theme="%s"><script type="application/json">%s</script></tip-stream>',
    esc_attr( $a['handle'] ), esc_attr( $a['accent'] ), esc_attr( $a['theme'] ), $config
  );
} );
```

Then drop `[tipjar handle="@you"]` into any post.
