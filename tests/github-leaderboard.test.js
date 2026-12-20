const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scriptPath = path.join(root, "github-leaderboard.js");
const script = fs.readFileSync(scriptPath, "utf8");

test("homepage references an existing GitHub leaderboard script", () => {
  assert.match(html, /<script src="\.\/github-leaderboard\.js" defer><\/script>/);
  assert.ok(fs.existsSync(scriptPath));
});

test("leaderboard is scoped to the portfolio repository and account", () => {
  assert.match(script, /johncharlessarwi-dot\/johncharlessarwi\.github\.io\/contributors\?per_page=100/);
  assert.match(script, /ownerLogin = "johncharlessarwi-dot"/);
});

test("leaderboard validates records and creates DOM nodes without HTML injection", () => {
  assert.match(script, /Number\.isSafeInteger\(value\.contributions\)/);
  assert.match(script, /\.filter\(isContributor\)/);
  assert.match(script, /textContent/);
  assert.match(script, /replaceChildren/);
  assert.doesNotMatch(script, /innerHTML\s*=/);
});

test("leaderboard has a bounded request and graceful offline state", () => {
  assert.match(script, /AbortSignal\.timeout\(8000\)/);
  assert.match(script, /TEMPORARILY OFFLINE/);
});
