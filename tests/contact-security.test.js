const test = require("node:test");
const assert = require("node:assert/strict");
const contactHandler = require("../api/contact");
const configHandler = require("../api/contact-config");

function responseRecorder() {
  return {
    headers: {}, statusCode: 200, body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}
async function call(handler, req) {
  const res = responseRecorder();
  await handler(req, res);
  return res;
}
function request(overrides = {}, ip = "203.0.113.50") {
  return {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: {
      name: "Test Customer",
      email: "customer@example.com",
      service: "Website development",
      message: "I need a responsive website for my business.",
      ...overrides
    }
  };
}
function saveEnv(names) {
  const values = Object.fromEntries(names.map(name => [name, process.env[name]]));
  return () => names.forEach(name => {
    if (values[name] === undefined) delete process.env[name];
    else process.env[name] = values[name];
  });
}
const envNames = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RATE_LIMIT_HASH_SECRET",
  "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY", "GOOGLE_APPS_SCRIPT_URL", "ORDER_WEBHOOK_SECRET"];

test("contact config exposes only the public Turnstile site key", async () => {
  const restore = saveEnv(envNames);
  process.env.TURNSTILE_SITE_KEY = "site-key-public";
  process.env.TURNSTILE_SECRET_KEY = "server-secret-must-not-leak";
  try {
    const res = await call(configHandler, { method: "GET" });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { turnstileSiteKey: "site-key-public" });
    assert.doesNotMatch(JSON.stringify(res.body), /server-secret-must-not-leak/);
  } finally { restore(); }
});

test("contact config rejects non-GET methods", async () => {
  const res = await call(configHandler, { method: "POST" });
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "GET");
});

test("Supabase stores business enquiries through the server-only RPC", async () => {
  const restore = saveEnv(envNames);
  const originalFetch = global.fetch;
  process.env.SUPABASE_URL = "https://portfolio-test.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "server-only-service-role-key";
  delete process.env.TURNSTILE_SECRET_KEY;
  delete process.env.GOOGLE_APPS_SCRIPT_URL;
  delete process.env.ORDER_WEBHOOK_SECRET;
  let forwarded;
  global.fetch = async (url, options) => {
    forwarded = { url, options, body: JSON.parse(options.body) };
    return new Response(JSON.stringify("00000000-0000-4000-8000-000000000001"), { status: 200 });
  };
  try {
    const res = await call(contactHandler, request({ inquiryType: "business" }, "203.0.113.51"));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.persistence, "supabase");
    assert.equal(res.body.notificationSent, false);
    assert.match(forwarded.url, /\/rest\/v1\/rpc\/submit_contact_submission$/);
    assert.equal(forwarded.options.headers.apikey, "server-only-service-role-key");
    assert.equal(forwarded.body.p_payload.inquiry_type, "business");
    assert.match(forwarded.body.p_ip_hash, /^[a-f0-9]{64}$/);
    assert.doesNotMatch(JSON.stringify(res.body), /server-only-service-role-key/);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("Supabase rate-limit responses become HTTP 429", async () => {
  const restore = saveEnv(envNames);
  const originalFetch = global.fetch;
  process.env.SUPABASE_URL = "https://portfolio-test.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "server-only-service-role-key";
  delete process.env.TURNSTILE_SECRET_KEY;
  global.fetch = async () => new Response(JSON.stringify({ message: "rate_limit_exceeded" }), { status: 400 });
  try {
    const res = await call(contactHandler, request({}, "203.0.113.52"));
    assert.equal(res.statusCode, 429);
    assert.equal(res.headers["Retry-After"], "600");
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("job enquiries require a role and persist as a separate inquiry type", async () => {
  const restore = saveEnv(envNames);
  const originalFetch = global.fetch;
  process.env.SUPABASE_URL = "https://portfolio-test.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "server-only-service-role-key";
  delete process.env.TURNSTILE_SECRET_KEY;
  global.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.p_payload.inquiry_type, "job");
    assert.equal(body.p_payload.role, "Frontend Engineer");
    assert.equal(body.p_payload.service, "Job opportunity");
    return new Response(JSON.stringify("00000000-0000-4000-8000-000000000002"), { status: 200 });
  };
  try {
    const missingRole = await call(contactHandler, request({ inquiryType: "job" }, "203.0.113.53"));
    assert.equal(missingRole.statusCode, 400);
    const res = await call(contactHandler, request({ inquiryType: "job", role: "Frontend Engineer", service: "" }, "203.0.113.54"));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.persistence, "supabase");
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("Turnstile is verified server-side before the email webhook is called", async () => {
  const restore = saveEnv(envNames);
  const originalFetch = global.fetch;
  process.env.TURNSTILE_SECRET_KEY = "turnstile-server-secret";
  process.env.TURNSTILE_SITE_KEY = "turnstile-site-key";
  process.env.GOOGLE_APPS_SCRIPT_URL = "https://script.google.com/macros/s/test-deployment/exec";
  process.env.ORDER_WEBHOOK_SECRET = "test-webhook-secret";
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    if (String(url).includes("challenges.cloudflare.com")) {
      const params = new URLSearchParams(options.body);
      assert.equal(params.get("secret"), "turnstile-server-secret");
      assert.equal(params.get("response"), "valid-turnstile-token");
      assert.equal(params.get("remoteip"), "203.0.113.55");
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    const payload = JSON.parse(options.body);
    return new Response(JSON.stringify({ ok: true, orderId: payload.orderId }), { status: 200 });
  };
  try {
    const res = await call(contactHandler, request({ turnstileToken: "valid-turnstile-token" }, "203.0.113.55"));
    assert.equal(res.statusCode, 200);
    assert.equal(calls.length, 2);
    assert.equal(res.body.notificationSent, true);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("configured Turnstile rejects a missing token before any outbound request", async () => {
  const restore = saveEnv(envNames);
  const originalFetch = global.fetch;
  process.env.TURNSTILE_SECRET_KEY = "turnstile-server-secret";
  process.env.TURNSTILE_SITE_KEY = "turnstile-site-key";
  let called = false;
  global.fetch = async () => { called = true; throw new Error("should not call"); };
  try {
    const res = await call(contactHandler, request({}, "203.0.113.56"));
    assert.equal(res.statusCode, 400);
    assert.equal(called, false);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("fallback Apps Script path limits a single IP to five submissions per ten minutes", async () => {
  const restore = saveEnv(envNames);
  const originalFetch = global.fetch;
  process.env.GOOGLE_APPS_SCRIPT_URL = "https://script.google.com/macros/s/test-deployment/exec";
  process.env.ORDER_WEBHOOK_SECRET = "test-webhook-secret";
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;
  let sent = 0;
  global.fetch = async (_url, options) => {
    sent += 1;
    const payload = JSON.parse(options.body);
    return new Response(JSON.stringify({ ok: true, orderId: payload.orderId }), { status: 200 });
  };
  try {
    for (let i = 0; i < 5; i += 1) {
      const res = await call(contactHandler, request({}, "203.0.113.57"));
      assert.equal(res.statusCode, 200);
    }
    const blocked = await call(contactHandler, request({}, "203.0.113.57"));
    assert.equal(blocked.statusCode, 429);
    assert.equal(blocked.headers["Retry-After"], "600");
    assert.equal(sent, 5);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("contact SQL keeps submissions private and limits the RPC to service_role", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const sql = fs.readFileSync(path.join(__dirname, "..", "database", "contact-submissions.sql"), "utf8");
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all on table public\.contact_submissions from public, anon, authenticated/i);
  assert.match(sql, /revoke all on function public\.submit_contact_submission\(jsonb, text\) from public, anon, authenticated/i);
  assert.match(sql, /grant execute on function public\.submit_contact_submission\(jsonb, text\) to service_role/i);
  assert.match(sql, /interval '10 minutes'/);
  assert.match(sql, /request_count > 5/);
  assert.doesNotMatch(sql, /security definer/i);
});

test("incomplete Turnstile configuration fails closed and does not expose a half-configured widget", async () => {
  const restore = saveEnv(envNames);
  const originalFetch = global.fetch;
  process.env.TURNSTILE_SECRET_KEY = "turnstile-server-secret";
  delete process.env.TURNSTILE_SITE_KEY;
  let called = false;
  global.fetch = async () => { called = true; throw new Error("should not call"); };
  try {
    const config = await call(configHandler, { method: "GET" });
    assert.deepEqual(config.body, { turnstileSiteKey: null });
    const res = await call(contactHandler, request({}, "203.0.113.58"));
    assert.equal(res.statusCode, 503);
    assert.equal(called, false);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});
