const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/contact");

function responseRecorder() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

function validRequest() {
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.10, 10.0.0.1"
    },
    body: {
      name: "Test Customer",
      email: "customer@example.com",
      phone: "0712 345 678",
      service: "Website development",
      message: "I need a responsive website for my business."
    }
  };
}

async function callHandler() {
  const res = responseRecorder();
  await handler(validRequest(), res);
  return res;
}

const envKeys = [
  "GOOGLE_APPS_SCRIPT_URL",
  "ORDER_WEBHOOK_SECRET",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "PORTFOLIO_ENQUIRY_DATABASE_REQUIRED"
];

function withEnvironment(values) {
  const previous = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
  for (const key of envKeys) {
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }
  return () => {
    for (const key of envKeys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  };
}

const configured = {
  GOOGLE_APPS_SCRIPT_URL: "https://script.google.com/macros/s/test-deployment/exec",
  ORDER_WEBHOOK_SECRET: "test-webhook-secret",
  SUPABASE_URL: "https://portfolio-test.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
  PORTFOLIO_ENQUIRY_DATABASE_REQUIRED: "true"
};

test("required database mode fails closed when Supabase credentials are absent", async () => {
  const restore = withEnvironment({
    GOOGLE_APPS_SCRIPT_URL: configured.GOOGLE_APPS_SCRIPT_URL,
    ORDER_WEBHOOK_SECRET: configured.ORDER_WEBHOOK_SECRET,
    PORTFOLIO_ENQUIRY_DATABASE_REQUIRED: "true"
  });
  const originalFetch = global.fetch;
  global.fetch = async () => { throw new Error("No upstream calls expected"); };
  try {
    const res = await callHandler();
    assert.equal(res.statusCode, 503);
    assert.match(res.body.error, /storage is not configured/i);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("persists enquiry, applies IP-hash rate limit and then sends email notification", async () => {
  const restore = withEnvironment(configured);
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options = {}) => {
    calls.push({ url, options });
    if (url.endsWith("/rpc/consume_portfolio_enquiry_rate_limit")) {
      const payload = JSON.parse(options.body);
      assert.match(payload.p_fingerprint_hash, /^[a-f0-9]{64}$/);
      assert.equal(payload.p_limit, 3);
      assert.equal(payload.p_window_seconds, 600);
      return new Response("true", { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.endsWith("/rest/v1/portfolio_enquiries") && options.method === "POST") {
      const row = JSON.parse(options.body);
      assert.match(row.order_id, /^JOS-\d{8}-[A-F0-9]{8}$/);
      assert.equal(row.name, "Test Customer");
      assert.equal(row.phone, "+255712345678");
      assert.equal(row.notification_status, "pending");
      assert.equal(options.headers.Authorization, "Bearer test-service-role-key");
      return new Response(null, { status: 201 });
    }
    if (url === configured.GOOGLE_APPS_SCRIPT_URL) {
      const payload = JSON.parse(options.body);
      return new Response(JSON.stringify({ ok: true, orderId: payload.orderId }), {
        status: 200, headers: { "content-type": "application/json" }
      });
    }
    if (url.includes("/rest/v1/portfolio_enquiries?order_id=") && options.method === "PATCH") {
      assert.deepEqual(JSON.parse(options.body), { notification_status: "sent" });
      return new Response(null, { status: 204 });
    }
    throw new Error("Unexpected upstream request: " + url);
  };
  try {
    const res = await callHandler();
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.match(res.body.orderId, /^JOS-\d{8}-[A-F0-9]{8}$/);
    assert.deepEqual(calls.map(call => call.options.method), ["POST", "POST", "POST", "PATCH"]);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("returns 429 and does not persist or email when rate limit is exceeded", async () => {
  const restore = withEnvironment(configured);
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options = {}) => {
    calls.push(url);
    assert.ok(url.endsWith("/rpc/consume_portfolio_enquiry_rate_limit"));
    return new Response("false", { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const res = await callHandler();
    assert.equal(res.statusCode, 429);
    assert.equal(res.headers["Retry-After"], "600");
    assert.equal(calls.length, 1);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("fails safely when the enquiry database cannot persist a submission", async () => {
  const restore = withEnvironment(configured);
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options = {}) => {
    calls.push(url);
    if (url.endsWith("/rpc/consume_portfolio_enquiry_rate_limit")) {
      return new Response("true", { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("database unavailable", { status: 503 });
  };
  try {
    const res = await callHandler();
    assert.equal(res.statusCode, 503);
    assert.match(res.body.error, /save your enquiry securely/i);
    assert.equal(calls.length, 2);
  } finally {
    global.fetch = originalFetch;
    restore();
  }
});

test("database migration keeps enquiry records private and grants access only to service role", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const sql = fs.readFileSync(path.join(__dirname, "..", "supabase/migrations/20261223000000_create_portfolio_enquiries.sql"), "utf8");
  assert.match(sql, /alter table public\.portfolio_enquiries enable row level security/i);
  assert.match(sql, /revoke all on table public\.portfolio_enquiries from public, anon, authenticated/i);
  assert.match(sql, /grant insert, update on table public\.portfolio_enquiries to service_role/i);
  assert.match(sql, /security definer/i);
  assert.match(sql, /grant execute on function public\.consume_portfolio_enquiry_rate_limit[\s\S]*to service_role/i);
  assert.doesNotMatch(sql, /grant .* to anon|grant .* to authenticated/i);
});
