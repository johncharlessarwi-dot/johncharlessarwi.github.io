const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const pages = [
  "index.html", "about.html", "projects.html", "updates.html", "services.html",
  "pricing.html", "resume.html", "contact.html", "bizflow-ai.html",
  "software-developer-tanzania.html", "custom-software-development-tanzania.html",
  "privacy.html", "terms.html", "thank-you.html"
];

test("all public pages include privacy-friendly Vercel Web Analytics", () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    assert.match(html, /window\.va=window\.va\|\|function/);
    assert.match(html, /src="\/_vercel\/insights\/script\.js"/);
  }
});

test("font stylesheets use swap, bounded weights and non-blocking loading", () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const fontLinks = html.match(/fonts\.googleapis\.com\/css2\?[^"]+/g) || [];
    for (const link of fontLinks) {
      assert.match(link, /display=swap/);
      assert.match(link, /Manrope:wght@400;700;800/);
      assert.match(link, /DM\+Mono:wght@400/);
    }
    if (fontLinks.length) assert.match(html, /media="print" onload="this\.media='all'"/);
  }
});

test("portfolio images declare intrinsic dimensions", () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const images = html.match(/<img\b[^>]*>/gi) || [];
    for (const image of images) {
      assert.match(image, /\bwidth="[1-9]\d*"/);
      assert.match(image, /\bheight="[1-9]\d*"/);
    }
  }
});

test("static assets have immutable caching while root scripts remain revalidatable", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  const assets = config.headers.find(rule => rule.source === "/assets/(.*)");
  const scripts = config.headers.find(rule => rule.source === "/(.*)\\.(css|js)");
  assert.match(assets.headers[0].value, /max-age=31536000, immutable/);
  assert.match(scripts.headers[0].value, /max-age=0/);
  assert.match(scripts.headers[0].value, /s-maxage=86400/);
});

test("mobile Lighthouse workflow measures core page routes on throttled 4G", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/lighthouse.yml"), "utf8");
  assert.match(workflow, /--form-factor=mobile/);
  assert.ok(workflow.includes("node scripts/lighthouse-server.js"));
  const previewServer = fs.readFileSync(path.join(root, "scripts/lighthouse-server.js"), "utf8");
  assert.match(previewServer, /Content-Encoding/);
  assert.ok(previewServer.includes("/api/github"));
  assert.match(workflow, /--throttling\.rttMs=150/);
  assert.match(workflow, /--throttling\.cpuSlowdownMultiplier=4/);
  for (const page of ["index.html", "projects.html", "contact.html", "resume.html"]) assert.ok(workflow.includes(page));
});

test("homepage JavaScript files pass Node syntax validation", () => {
  for (const file of ["app.js", "navigation.js", "analytics.js", "github-leaderboard.js"]) {
    const result = spawnSync(process.execPath, ["--check", path.join(root, file)], { encoding: "utf8" });
    assert.equal(result.status, 0, file + " has a syntax error: " + result.stderr);
  }
});

test("secondary GitHub feeds load only when their sections approach the viewport", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(app, /observeFeed\("projects"/);
  assert.ok(app.includes('{rootMargin:"0px",threshold:0.01}'));
  assert.match(app, /observeFeed\("events"/);
  assert.match(app, /observeFeed\("deployments-list"/);
  assert.match(app, /observeFeed\("project-updates"/);
  assert.ok(!app.includes("scheduleSecondaryLoads"));
  const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(home, /id="sync" aria-live="polite">GITHUB PROFILE DATA/);
  assert.ok(!home.includes("github-leaderboard.js"));
  assert.match(home, /data-ranking-scope="tanzania"/);
  assert.doesNotMatch(home, /Connecting to GitHub/);
  assert.match(css, /content-visibility:auto/);
  assert.match(css, /contain-intrinsic-size:auto 850px/);
});

test("mobile text and skeleton animations avoid paint-heavy properties", () => {
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(css, /@media\(max-width:800px\)/);
  assert.match(css, /\.kinetic-word-window span\{\s*animation:kineticSwapMobile/);
  const mobileAnimation = css.match(/@keyframes kineticSwapMobile\{([\s\S]*?)\n\}/)?.[1] || "";
  assert.ok(mobileAnimation, "mobile kinetic animation should exist");
  assert.doesNotMatch(mobileAnimation, /filter\s*:/, "mobile motion should avoid animated blur filters");
  assert.match(mobileAnimation, /opacity:/);
  assert.match(mobileAnimation, /transform:/);
  assert.match(css, /\.skeleton\{\s*animation:none!important/);
  assert.match(css, /\.national-rank-value strong\{[\s\S]*?animation:none!important/);
});
