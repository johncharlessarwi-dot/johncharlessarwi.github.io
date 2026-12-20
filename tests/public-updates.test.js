const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("public updates page identifies Moshi and links to public distribution channels", () => {
  const html = read("updates.html");
  assert.match(html, /Moshi, Kilimanjaro, Tanzania/);
  assert.match(html, /updates\.xml/);
  assert.match(html, /updates\.json/);
  assert.match(html, /linkedin\.com\/sharing\/share-offsite/);
  assert.match(html, /twitter\.com\/intent\/tweet/);
  assert.match(html, /wa\.me/);
});

test("public updates page renders feed entries using safe text nodes", () => {
  const html = read("updates.html");
  assert.match(html, /fetch\("\.\/updates\.json"/);
  assert.match(html, /textContent/);
  assert.match(html, /noopener noreferrer/);
  assert.doesNotMatch(html, /innerHTML\s*=/);
});

test("JSON activity feed contains only a verified public commit reference", () => {
  const feed = JSON.parse(read("updates.json"));
  assert.ok(Array.isArray(feed.updates));
  assert.ok(feed.updates.length > 0);
  for (const item of feed.updates) {
    assert.match(item.sha, /^[a-f0-9]{40}$/);
    assert.match(item.url, /^https:\/\/github\.com\/johncharlessarwi-dot\//);
    assert.ok(item.title && item.date && item.summary);
  }
});

test("RSS feed exposes the public updates subscription endpoint", () => {
  const rss = read("updates.xml");
  assert.match(rss, /<rss version="2\.0">/);
  assert.match(rss, /<channel>/);
  assert.match(rss, /<item>/);
  assert.match(rss, /github\.com\/johncharlessarwi-dot/);
});

test("GitHub Actions refreshes feeds on main pushes and on a daily schedule", () => {
  const workflow = read(".github/workflows/public-updates.yml");
  assert.match(workflow, /branches: \[main\]/);
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /repos\.listCommits/);
  assert.match(workflow, /git push origin main/);
  assert.match(workflow, /contents: write/);
});
