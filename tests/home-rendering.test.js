const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("homepage hero stays visible for first paint", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "navigation.js"), "utf8");

  assert.match(source, /const isHomePage = Boolean\(document\.querySelector\("main#main-content > section#home"\)\)/);
  assert.match(source, /\? "main#main-content > section:not\(#home\)"/);
  assert.match(source, /Keep the homepage hero visible for the first paint and LCP/);
});

test("non-home pages retain the existing progressive reveal selectors", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "navigation.js"), "utf8");

  for (const selector of [".page-hero", ".section", ".band", ".card", ".faq-item"]) {
    assert.ok(source.includes(selector), `expected progressive reveal selector ${selector}`);
  }
});
