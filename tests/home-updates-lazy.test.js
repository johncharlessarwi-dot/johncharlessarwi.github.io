const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("homepage updates feed is deferred and loads only near the viewport", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const script = fs.readFileSync(path.join(root, "home-updates.js"), "utf8");
  assert.match(html, /<script src="\.\/home-updates\.js" defer><\/script>/);
  assert.doesNotMatch(html, /fetch\("\.\/updates\.json"/);
  assert.match(html, /id="home-updates-list"[^>]*aria-busy="true"/);
  assert.match(script, /new IntersectionObserver/);
  assert.match(script, /rootMargin: "160px 0px"/);
  assert.match(script, /cache: "default"/);
  assert.match(script, /observer\.disconnect\(\)/);
  assert.match(script, /if \("IntersectionObserver" in window\)/);
  assert.match(script, /View GitHub activity/);
  assert.match(script, /https:\/\/github\.com\/johncharlessarwi-dot/);
  assert.match(script, /finally \{[\s\S]*root\.setAttribute\("aria-busy", "false"\)/);
});
