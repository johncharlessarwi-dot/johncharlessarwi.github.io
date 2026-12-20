const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/github");

function response(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => body };
}

function mockResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("GET returns a cached same-origin GitHub snapshot", async () => {
  const originalFetch = global.fetch;
  const originalToken = process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_TOKEN;
  const repoNames = [
    "bizflow-ai", "fima-microfinance-management-system", "wpms",
    "BHOKE-AGROVERT-SYSTEM", "JOB-CRAFT-AGENTIC-AI", "safe-net",
    "campusconnectapp", "agentic-tourism-platform"
  ];
  const calls = [];
  global.fetch = async (url) => {
    const parsed = new URL(url);
    calls.push(parsed.pathname);
    if (parsed.pathname === "/users/johncharlessarwi-dot") return response({ public_repos: 31, followers: 10 });
    if (parsed.pathname === "/users/johncharlessarwi-dot/repos") return response(repoNames.map(name => ({ name, stargazers_count: 2 })));
    if (parsed.pathname === "/users/johncharlessarwi-dot/events/public") return response([{ type: "PushEvent" }]);
    if (parsed.pathname.includes("/commits")) return response([{ sha: "abc1234", commit: { message: "test commit" } }]);
    return response({}, 404);
  };

  try {
    const res = mockResponse();
    await handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.match(res.headers["Cache-Control"], /s-maxage=1800/);\n    assert.match(res.headers["Cache-Control"], /stale-while-revalidate=86400/);\n    assert.equal(res.body.partial, false);\n    assert.equal(res.body.feeds.featuredCommits, "available");
    assert.equal(res.body.profile.public_repos, 31);
    assert.equal(res.body.repos.length, 8);
    assert.equal(res.body.events.length, 1);
    assert.equal(res.body.commits.wpms.sha, "abc1234");
    assert.equal(calls.filter(path => path.includes("/commits")).length, 8);
  } finally {
    global.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = originalToken;
  }
});

test("non-GET requests are rejected without calling GitHub", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => { throw new Error("fetch should not run"); };
  try {
    const res = mockResponse();
    await handler({ method: "POST" }, res);
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.Allow, "GET");
  } finally {
    global.fetch = originalFetch;
  }
});

test("GitHub outage returns a safe fallback payload", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => { throw new Error("network unavailable"); };
  try {
    const res = mockResponse();
    await handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.staleFallback, true);
    assert.deepEqual(res.body.repos, []);
  } finally {
    global.fetch = originalFetch;
  }
});


test("a partial GitHub outage keeps successful feeds available and marks the snapshot partial", async () => {
  const originalFetch = global.fetch;
  global.fetch = async url => {
    const parsed = new URL(url);
    if (parsed.pathname === "/users/johncharlessarwi-dot") return response({ public_repos: 31, followers: 10 });
    if (parsed.pathname === "/users/johncharlessarwi-dot/repos") return response([{ name: "wpms", stargazers_count: 3 }]);
    if (parsed.pathname === "/users/johncharlessarwi-dot/events/public") throw new Error("rate limited");
    if (parsed.pathname.includes("/commits")) return response([{ sha: "wpms123", commit: { message: "update" } }]);
    return response({}, 404);
  };
  try {
    const res = mockResponse();
    await handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.profile.public_repos, 31);
    assert.equal(res.body.repos.length, 1);
    assert.deepEqual(res.body.events, []);
    assert.equal(res.body.partial, true);
    assert.equal(res.body.feeds.activity, "unavailable");
    assert.equal(res.body.commits.wpms.sha, "wpms123");
  } finally {
    global.fetch = originalFetch;
  }
});

test("a total GitHub outage is not cached and includes a direct profile fallback", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => { throw new Error("network unavailable"); };
  try {
    const res = mockResponse();
    await handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.equal(res.headers["Retry-After"], "60");
    assert.equal(res.body.staleFallback, true);
    assert.equal(res.body.profileUrl, "https://github.com/johncharlessarwi-dot");
  } finally {
    global.fetch = originalFetch;
  }
});
