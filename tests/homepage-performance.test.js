const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("homepage renders six hand-curated repositories instead of all public repositories", () => {
  const app = read("app.js");
  const featured = app.match(/const featured=\[([\s\S]*?)\n\];/);
  assert.ok(featured, "curated repository list should exist");
  const names = [...featured[1].matchAll(/\{name:"([^"]+)"/g)].map(match => match[1]);
  assert.equal(names.length, 6);
  assert.equal(new Set(names).size, 6);
  assert.match(app, /const INITIAL_PROJECT_LIMIT=6/);
  assert.match(app, /projects=top\.map/);
  assert.doesNotMatch(app, /const rest=repos\.filter/);
  assert.match(read("index.html"), /id="projects"/);
});

test("homepage defers offscreen section rendering and pauses animations outside the viewport", () => {
  const css = read("styles.css");
  const navigation = read("navigation.js");
  assert.match(css, /content-visibility:auto/);
  assert.match(css, /contain-intrinsic-size:auto/);
  assert.match(css, /animation-play-state:paused!important/);
  assert.match(navigation, /const motionBlocks/);
  assert.match(navigation, /new IntersectionObserver/);
  assert.match(navigation, /is-in-view/);
});

test("technology marquee has one accessible pause controller", () => {
  const app = read("app.js");
  const navigation = read("navigation.js");
  const html = read("index.html");
  assert.match(html, /id="marquee-toggle"[^>]*aria-pressed="false"/);
  assert.match(app, /marqueeToggle\.addEventListener\("click"/);
  assert.match(app, /setMarqueePaused/);
  assert.doesNotMatch(navigation, /marqueeToggle\.addEventListener/);
});
