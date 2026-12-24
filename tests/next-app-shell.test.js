const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("Next.js App Router foundation uses strict TypeScript and Tailwind v4", () => {
  const pkg = JSON.parse(read("package.json"));
  const tsconfig = JSON.parse(read("tsconfig.json"));
  assert.match(pkg.dependencies.next, /^\^16\./);
  assert.match(pkg.dependencies.react, /^\^19\./);
  assert.ok(pkg.devDependencies.tailwindcss.startsWith("^4."));
  assert.equal(tsconfig.compilerOptions.strict, true);
  assert.ok(fs.existsSync(path.join(root, "app/layout.tsx")));
  assert.ok(fs.existsSync(path.join(root, "app/globals.css")));
});

test("new homepage preserves the owner's verified identity and Moshi location", () => {
  const page = read("app/page.tsx");
  assert.match(page, /John Charles Sarwi/);
  assert.match(page, /Software Developer/);
  assert.match(page, /Moshi, Tanzania/);
  assert.match(page, /JOHN ONLINE SERVICES AND APPLICATIONS/);
  assert.doesNotMatch(page, /Dar es Salaam/);
});

test("public project cards use known public destinations and avoid private projects", () => {
  const page = read("app/page.tsx");
  assert.match(page, /https:\/\/wpms-ten\.vercel\.app\//);
  assert.match(page, /https:\/\/fima-microfinance-management-system\.vercel\.app\//);
  assert.match(page, /https:\/\/github\.com\/johncharlessarwi-dot\/safe-net/);
  assert.doesNotMatch(page, /bizflow-ai-xi\.vercel\.app/);
});

test("homepage includes semantic landmarks, accessible navigation and reduced-motion support", () => {
  const page = read("app/page.tsx");
  const css = read("app/globals.css");
  const layout = read("app/layout.tsx");
  assert.match(page, /<main id="main-content">/);
  assert.match(page, /aria-label="Primary navigation"/);
  assert.match(page, /aria-labelledby="hero-title"/);
  assert.match(layout, /Skip to main content/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /@media \(max-width: 640px\)/);
});

test("homepage SEO metadata retains the existing canonical identity and social image", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /john-charles-sarwi-portfolio\.vercel\.app/);
  assert.match(layout, /\/assets\/og-image\.jpg/);
  assert.match(layout, /application\/rss\+xml/);
});
