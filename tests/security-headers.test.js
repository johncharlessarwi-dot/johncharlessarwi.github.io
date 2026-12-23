const test = require("node:test");
const assert = require("node:assert/strict");
const config = require("../vercel.json");
const global = config.headers.find((entry) => entry.source === "/(.*)");
const headers = Object.fromEntries(global.headers.map(({key,value}) => [key.toLowerCase(), value]));
const csp = headers["content-security-policy"];

test("Vercel global security policy enforces HTTPS and common response protections", () => {
  assert.match(headers["strict-transport-security"], /max-age=31536000/);
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin");
  assert.equal(headers["x-frame-options"], "DENY");
  assert.match(headers["permissions-policy"], /camera=\(\)/);
});

test("Vercel CSP has a same-origin default and denies framing and active plugin content", () => {
  for (const directive of [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "upgrade-insecure-requests"
  ]) assert.ok(csp.includes(directive), "CSP should include " + directive);
});

test("CSP limits image and media sources while allowing required integrations", () => {
  assert.ok(csp.includes("img-src 'self' data: blob: https://avatars.githubusercontent.com"));
  assert.ok(csp.includes("media-src 'self' blob:"));
  assert.ok(csp.includes("https://challenges.cloudflare.com"));
  assert.ok(csp.includes("https://vitals.vercel-insights.com"));
  assert.doesNotMatch(csp, /(?:img-src|media-src)\s+[^;]*https:\s*(?:;|$)/);
  assert.doesNotMatch(csp, /unsafe-eval/);
});
