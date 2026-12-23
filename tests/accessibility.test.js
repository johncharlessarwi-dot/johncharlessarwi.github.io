const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const pages = [
  "index.html", "about.html", "projects.html", "updates.html", "services.html",
  "pricing.html", "resume.html", "contact.html", "bizflow-ai.html",
  "software-developer-tanzania.html", "custom-software-development-tanzania.html",
  "privacy.html", "terms.html", "thank-you.html"
];

test("all public pages have a valid language, one h1, a main landmark and a working skip link", () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    assert.match(html, /<html[^>]*lang="en"/i, page + " needs lang=en");
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, page + " must have exactly one h1");
    const main = html.match(/<main\b[^>]*\bid="([^"]+)"/i);
    assert.ok(main, page + " needs a named main landmark");
    assert.ok(html.includes('class="skip-link" href="#' + main[1] + '"'), page + " skip link must target main");
  }
});

test("primary navigation exposes a label and current page state", () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    if (!/<nav\b/i.test(html)) continue;
    assert.match(html, /<nav[^>]*aria-label="Primary navigation"/i, page + " navigation needs a label");
    const nav = (html.match(/<nav\b[\s\S]*?<\/nav>/i) || [])[0] || "";
    const current = nav.match(/<a[^>]*aria-current="page"[^>]*>/i);
    const route = page === "index.html" ? "/" : "/" + page.replace(/\.html$/, "");
    if (nav.includes('href="' + route + '"')) {
      assert.ok(current, page + " current nav link needs aria-current");
      assert.ok(current[0].includes('href="' + route + '"'), page + " aria-current must be on its own link");
    }
  }
});

test("mobile navigation keeps a primary contact CTA and closes on outside interaction", () => {
  const navigation = fs.readFileSync(path.join(root, "navigation.js"), "utf8");
  assert.match(navigation, /menu\.setAttribute\("aria-expanded"/);
  assert.match(navigation, /document\.addEventListener\("click"/);
  assert.match(navigation, /!nav\.contains\(event\.target\) && !menu\.contains\(event\.target\)/);

  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const nav = (html.match(/<nav\b[\s\S]*?<\/nav>/i) || [])[0];
    if (!nav) continue;
    assert.match(nav, /href="\/contact"[^>]*class="navbtn"|class="navbtn"[^>]*href="\/contact"/, page + " mobile nav needs its primary contact CTA");
  }
});

test("project overview dialog traps focus and restores focus to its opener", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(html, /<dialog[^>]*aria-labelledby="case-study-title"[^>]*aria-describedby="case-study-summary"/);
  assert.match(app, /caseDialog\.addEventListener\("keydown"/);
  assert.match(app, /caseDialog\.addEventListener\("close"/);
  assert.match(app, /lastCaseTrigger\.focus\(\)/);
});

test("technology marquee can be paused and reduced motion disables animation", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(html, /id="marquee-toggle"[^>]*aria-pressed="false"/);
  assert.match(html, /<button id="marquee-toggle"[^>]*>Pause marquee<\/button>/);
  assert.doesNotMatch(html, /id="marquee-toggle"[^>]*aria-label=/);
  assert.match(app, /setMarqueePaused/);
  assert.match(css, /\.kinetic-marquee\.is-paused \.kinetic-track/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /\.kinetic-track\{animation:none!important\}/);
});

test("touch controls and keyboard focus indicators meet the site-wide minimum", () => {
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(css, /nav a,#menu,button,\.primary,\.secondary,\.case-study-links a\{min-height:44px\}/);
  assert.match(css, /:focus-visible/);
  const resume = fs.readFileSync(path.join(root, "resume.html"), "utf8");
  assert.match(resume, /color:#556274/);
  assert.match(resume, /\.contact a\{display:inline-flex;align-items:center;min-height:44px/);
});

test("mobile workflow runs axe WCAG 2.2 AA and retains violation reports", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/lighthouse.yml"), "utf8");
  assert.ok(workflow.includes("@axe-core/cli@4.14.1"));
  assert.ok(workflow.includes("--tags=wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa"));
  assert.ok(workflow.includes("--save axe.json --dir ./axe-reports/"));
  assert.ok(workflow.includes("--exit --save axe.json"));
  assert.ok(!workflow.includes("--stdout"));
  assert.ok(workflow.includes("node scripts/axe-summary.js"));
  assert.ok(workflow.includes("axe-reports/*.json"));
  assert.ok(fs.existsSync(path.join(root, "scripts/axe-summary.js")));
});

test("icon-only controls have accessible names and asynchronous feeds announce updates", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /<button id="menu"[^>]*aria-label="Open navigation menu"/);
  assert.match(html, /<button id="case-study-close"[^>]*aria-label="Close project overview"/);
  for (const id of ["sync", "projects", "project-updates", "events", "deployments-list", "home-updates-list"]) {
    const node = html.match(new RegExp('<[^>]+id="' + id + '"[^>]*>'))?.[0] || "";
    assert.match(node, /aria-live="polite"/, id + " should announce asynchronous changes");
  }
});

test("mobile navigation moves focus into the menu and restores it after Escape", () => {
  const navigation = fs.readFileSync(path.join(root, "navigation.js"), "utf8");
  assert.match(navigation, /requestAnimationFrame\(\(\) => navLinks\[0\]\?\.focus\(\)\)/);
  assert.match(navigation, /if \(restoreFocus\) menu\.focus\(\)/);
  assert.match(navigation, /if \(event\.key === "Escape"\) closeMenu\(\{ restoreFocus: true \}\)/);
  assert.match(navigation, /event\.key === "Tab" && isOpen\(\)/);
  assert.match(navigation, /event\.shiftKey && document\.activeElement === first/);
  assert.match(navigation, /!event\.shiftKey && document\.activeElement === last/);
});
