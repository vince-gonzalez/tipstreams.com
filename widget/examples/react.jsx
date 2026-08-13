// React / Next.js example for <tip-stream>
//
//   npm install @f-keys/tip-widget
//
// The import registers the <tip-stream> custom element as a side effect.
// In Next.js App Router, put this in a Client Component ("use client").
// Custom elements render fine in React 19; on React <19 the attributes
// below are all strings, which is exactly what the element expects.

import { useEffect, useRef } from "react";
import "@f-keys/tip-widget";

const CONFIG = {
  heading: "Tip me",
  methods: [
    { type: "bitcoin", address: "YOUR_BTC_ADDRESS" },
    { type: "paypal", handle: "yourname" },
    { type: "cashapp", handle: "$yourtag" },
  ],
};

export default function TipJar() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onSelect = (e) => console.log("tip-select:", e.detail.uri);
    el.addEventListener("tip-select", onSelect);
    return () => el.removeEventListener("tip-select", onSelect);
  }, []);

  return (
    <tip-stream ref={ref} name="@you" accent="#f7931a" theme="dark">
      {/* config travels as an inline JSON script the element reads on mount */}
      <script
        type="application/json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(CONFIG) }}
      />
    </tip-stream>
  );
}
