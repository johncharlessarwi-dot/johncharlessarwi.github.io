const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("homepage numbered sections follow document order", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const numbers = [...html.matchAll(/<label>(0[1-8]) \/ /g)].map(match => match[1]);
  assert.deepEqual(numbers, ["01", "02", "03", "04", "05", "06", "07", "08"]);
});

test("homepage brand logos return to the root route", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const brandLinks = [...html.matchAll(/class="brand" href="([^"]+)"/g)].map(match => match[1]);
  assert.equal(brandLinks.length, 2);
  assert.deepEqual(brandLinks, ["/", "/"]);
  assert.doesNotMatch(html, /class="brand" href="#home"/);
});

test("official business website card no longer links back to the portfolio", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const card = html.match(/<div class="path-index">OFFICIAL WEBSITE<\/div>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card);
  assert.match(card, /href="https:\/\/johnonlineservices\.netlify\.app\//);
  assert.match(card, /target="_blank" rel="me noopener noreferrer"/);
  assert.doesNotMatch(card, /href="https:\/\/john-charles-sarwi-portfolio\.vercel\.app\//);
});
