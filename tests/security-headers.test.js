const test = require("node:test");
const assert = require("node:assert/strict");
const config = require("../vercel.json");
const global = config.headers.find((entry) => entry.source === "/(.*)");
const headers = Object.fromEntries(global.headers.map(({key,value}) => [key.toLowerCase(), value]));

test("Vercel global security policy enforces HTTPS", () => {
  assert.match(headers["strict-transport-security"], /max-age=31536000/);
});

test("Vercel CSP prohibits framing and active plugin content", () => {
  assert.match(headers["content-security-policy"], /frame-ancestors 'none'/);
  assert.match(headers["content-security-policy"], /object-src 'none'/);
  assert.match(headers["content-security-policy"], /base-uri 'self'/);
});


test("legacy browsers receive explicit clickjacking denial", () => {
  assert.equal(headers["x-frame-options"], "DENY");
});

test("CSP limits scripts, styles, fonts, connections and form destinations to required origins", () => {
  const csp = headers["content-security-policy"];
  for (const directive of [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    "connect-src 'self' https://vitals.vercel-insights.com https://vitals.vercel-analytics.com",
    "form-action 'self'",
    "frame-src 'none'",
    "upgrade-insecure-requests"
  ]) {
    assert.ok(csp.includes(directive), "CSP must include " + directive);
  }
});

test("global security headers explicitly prevent MIME sniffing and referrer leakage", () => {
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin");
  assert.match(headers["permissions-policy"], /camera=\(\)/);
  assert.match(headers["permissions-policy"], /microphone=\(\)/);
  assert.match(headers["permissions-policy"], /geolocation=\(\)/);
});
