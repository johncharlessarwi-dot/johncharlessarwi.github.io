const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("homepage identifies the developer's actual base as Moshi, Kilimanjaro", () => {
  const html = read("index.html");
  assert.match(html, /Moshi, Kilimanjaro, Tanzania/);
  assert.match(html, /"addressLocality": "Moshi"/);
  assert.match(html, /"addressRegion": "Kilimanjaro"/);
  assert.doesNotMatch(html, /Dar es Salaam|DAR ES SALAAM/i);
});

test("homepage includes education, founder profile and engineering focus", () => {
  const html = read("index.html");
  assert.match(html, /Second-year undergraduate at Mwenge Catholic University/);
  assert.match(html, /JOHN ONLINE SERVICES AND APPLICATIONS/);
  assert.match(html, /Full-stack & AI products/);
});

test("homepage presents the verified product portfolio", () => {
  const html = read("index.html");
  for (const name of ["BizFlow AI", "PHARMAFLOW / WPMS", "Winga Msomi", "Restaurant RMS", "AgrovetOS", "MWECAU Financial Guider"]) {
    assert.ok(html.includes(name), `missing portfolio project: ${name}`);
  }
  assert.match(html, /https:\/\/bizflow-ai-xi\.vercel\.app/);
  assert.match(html, /https:\/\/wpms-ten\.vercel\.app/);
});

test("shared navigation adds progressive scroll reveal and reduced-motion support", () => {
  const js = read("navigation.js");
  const css = read("styles.css");
  assert.match(js, /IntersectionObserver/);
  assert.match(js, /prefers-reduced-motion/);
  assert.match(css, /\.motion-reveal\.is-visible/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});
