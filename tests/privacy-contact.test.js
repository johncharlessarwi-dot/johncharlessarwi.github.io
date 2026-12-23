const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("privacy policy accurately describes business and job enquiry fields", () => {
  const html = read("privacy.html");
  assert.match(html, /business project form asks for your name, email address, optional Tanzanian mobile number, requested service and project description/i);
  assert.match(html, /separate job-opportunity form asks for your name, email address, optional phone number, role and message/i);
  assert.match(html, /fixed retention period will be published once it has been agreed and implemented/i);
});

test("privacy policy describes analytics event scope without form contents", () => {
  const html = read("privacy.html");
  assert.match(html, /custom events for WhatsApp, email and phone CTA clicks, form starts, successful form submissions and thank-you page views/i);
  assert.match(html, /do not include form messages, names, email addresses or phone numbers/i);
  assert.match(html, /keyed hash of the client IP, not the raw IP address/i);
});

test("server secrets never appear in client-side contact code or HTML", () => {
  const clientFiles = ["app.js", "contact.js", "analytics.js", "index.html", "contact.html"];
  for (const file of clientFiles) {
    const source = read(file);
    assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY|TURNSTILE_SECRET_KEY|ORDER_WEBHOOK_SECRET/);
  }
  assert.match(read("api/contact.js"), /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(read("api/contact.js"), /TURNSTILE_SECRET_KEY/);
  assert.match(read("api/contact-config.js"), /TURNSTILE_SITE_KEY/);
  assert.doesNotMatch(read("api/contact-config.js"), /TURNSTILE_SECRET_KEY\s*:/);
});

test("Vercel CSP allows Turnstile without opening the frame policy broadly", () => {
  const config = JSON.parse(read("vercel.json"));
  const headers = config.headers.find(entry => entry.source === "/(.*)").headers;
  const csp = headers.find(header => header.key === "Content-Security-Policy").value;
  assert.match(csp, /script-src[^;]*https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /frame-src[^;]*https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
});
