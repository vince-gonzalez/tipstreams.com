// Local smoke test — hits the real upstream and checks the Worker fixes the type.
//   node test.mjs
import worker from "./src/index.js";

const req = new Request("https://tipstreams.com/p/vince-gonzalez");
const res = await worker.fetch(req);
const body = await res.text();

const ct = res.headers.get("content-type") || "";
const nosniff = res.headers.get("x-content-type-options");
const looksHtml = /<!DOCTYPE html>/i.test(body);
const hasName = /Choose how to tip/i.test(body) || /No tip methods/i.test(body);

console.log("status:          ", res.status);
console.log("content-type:    ", ct);
console.log("x-content-type-*:", nosniff || "(none — good)");
console.log("body is HTML:    ", looksHtml);
console.log("renders content: ", hasName);

const pass = res.status === 200 && ct.includes("text/html") && !nosniff && looksHtml && hasName;
console.log(pass ? "\nPASS ✅ — /p/ now serves real text/html" : "\nFAIL ❌");
process.exit(pass ? 0 : 1);
