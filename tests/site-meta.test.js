const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/site-meta");

function responseMock() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

test("site metadata API returns the latest repository commit date with shared caching", async () => {
  const originalFetch = global.fetch;
  global.fetch = async (url, options) => {
    assert.match(url, /johncharlessarwi-dot\/johncharlessarwi\.github\.io\/commits\?per_page=1/);
    assert.equal(options.signal.constructor.name, "AbortSignal");
    return new Response(JSON.stringify([{
      html_url: "https://github.com/johncharlessarwi-dot/johncharlessarwi.github.io/commit/abc123",
      commit: { committer: { date: "2026-12-20T12:30:00Z" } }
    }]), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const res = responseMock();
    await handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.lastUpdated, "2026-12-20T12:30:00Z");
    assert.equal(res.body.source, "github-latest-commit");
    assert.match(res.headers["Cache-Control"], /s-maxage=1800/);
  } finally {
    global.fetch = originalFetch;
  }
});

test("site metadata API rejects non-GET methods", async () => {
  const res = responseMock();
  await handler({ method: "POST" }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "GET");
});

test("site metadata API fails safely when GitHub is unavailable", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => { throw new Error("offline"); };
  try {
    const res = responseMock();
    await handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.lastUpdated, null);
    assert.equal(res.body.source, "unavailable");
    assert.equal(res.headers["Cache-Control"], "no-store");
  } finally {
    global.fetch = originalFetch;
  }
});

test("shared navigation updates marked footer dates from cached site metadata", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const navigation = fs.readFileSync(path.join(__dirname, "..", "navigation.js"), "utf8");
  assert.match(navigation, /querySelectorAll\("\[data-last-updated\]"\)/);
  assert.match(navigation, /fetch\("\/api\/site-meta"/);
  assert.match(navigation, /Intl\.DateTimeFormat\("en-GB"/);
  assert.match(navigation, /Last updated: /);
});

test("Lighthouse preview server stubs the commit metadata endpoint", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const server = fs.readFileSync(path.join(__dirname, "..", "scripts", "lighthouse-server.js"), "utf8");
  assert.match(server, /pathname === "\/api\/site-meta"/);
  assert.match(server, /source: "preview-fixture"/);
});
