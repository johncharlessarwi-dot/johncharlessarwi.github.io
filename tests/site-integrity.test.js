const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const corePages = [
  "index.html", "about.html", "projects.html", "updates.html",
  "services.html", "pricing.html", "resume.html", "contact.html", "bizflow-ai.html", "wpms.html"
];

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function resolveInternalHref(page, href) {
  if (!href || href.startsWith("#") || /^(?:mailto:|tel:|javascript:|data:)/i.test(href)) return null;
  let url;
  try { url = new URL(href, "https://john-charles-sarwi-portfolio.vercel.app/"); }
  catch { return null; }
  if (url.origin !== "https://john-charles-sarwi-portfolio.vercel.app") return null;
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/_vercel/insights/script.js") return null;
  let target = path.posix.normalize(path.posix.join("/", pathname)).replace(/^\//, "");
  if (!target || pathname.endsWith("/")) target = path.posix.join(target, "index.html");
  else if (!path.posix.extname(target)) {
    if (fs.existsSync(path.join(root, target + ".html"))) target += ".html";
    else if (fs.existsSync(path.join(root, target, "index.html"))) target = path.posix.join(target, "index.html");
    else if (fs.existsSync(path.join(root, target + ".js"))) target += ".js";
  }
  return target;
}

test("core public pages have one language declaration and one H1", () => {
  for (const file of corePages) {
    const html = read(file);
    assert.match(html, /<html\b[^>]*\blang=["']en["']/i, file + " should declare English");
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, file + " should have exactly one H1");
  }
});

test("core public pages have unique, correctly sized SEO metadata", () => {
  const titles = new Set();
  const canonicals = new Set();
  for (const file of corePages) {
    const html = read(file);
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.replace(/&amp;/g, "&").trim();
    const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)/i)?.[1];
    const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']*)/i)?.[1];
    assert.ok(title && title.length >= 50 && title.length <= 60, file + " title should be 50–60 characters");
    assert.ok(description && description.length >= 140 && description.length <= 160, file + " description should be 140–160 characters");
    assert.ok(canonical, file + " should declare a canonical URL");
    assert.ok(!titles.has(title), "page titles should be unique: " + title);
    assert.ok(!canonicals.has(canonical), "canonical URLs should be unique: " + canonical);
    titles.add(title);
    canonicals.add(canonical);
  }
});

test("local navigation and asset links resolve to files or serverless handlers", () => {
  const htmlFiles = fs.readdirSync(root).filter(file => file.endsWith(".html"));
  const missing = [];
  for (const page of htmlFiles) {
    const html = read(page);
    for (const match of html.matchAll(/\bhref=["']([^"']+)["']/gi)) {
      const target = resolveInternalHref(page, match[1]);
      if (!target) continue;
      const fullPath = path.join(root, target);
      if (!fullPath.startsWith(root + path.sep) || !fs.existsSync(fullPath)) {
        missing.push(page + " -> " + match[1] + " (" + target + ")");
      }
    }
  }
  assert.deepEqual(missing, [], "broken local links: " + missing.join("; "));
});

test("sitemap contains only clean, resolvable public routes", () => {
  const xml = read("sitemap.xml");
  assert.match(read("robots.txt"), /Sitemap:\s*https:\/\/john-charles-sarwi-portfolio\.vercel\.app\/sitemap\.xml/i);
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
    const url = new URL(match[1]);
    assert.equal(url.origin, "https://john-charles-sarwi-portfolio.vercel.app");
    assert.ok(!url.pathname.endsWith(".html"), "sitemap should use clean URLs");
    const target = resolveInternalHref("sitemap.xml", url.href);
    assert.ok(target && fs.existsSync(path.join(root, target)), "sitemap route should resolve: " + url.pathname);
  }
});

test("external links opened in new tabs suppress opener access", () => {
  const htmlFiles = fs.readdirSync(root).filter(file => file.endsWith(".html"));
  const unsafe = [];
  for (const page of htmlFiles) {
    const html = read(page);
    for (const match of html.matchAll(/<a\b([^>]*\btarget=["']_blank["'][^>]*)>/gi)) {
      const rel = match[1].match(/\brel=["']([^"']*)["']/i)?.[1] || "";
      if (!/\bnoopener\b/i.test(rel) || !/\bnoreferrer\b/i.test(rel)) unsafe.push(page);
    }
  }
  assert.deepEqual(unsafe, [], "new-tab links need both noopener and noreferrer");
});

test("WPMS case study includes verified stack, project links and architecture visuals", () => {
  const html = read("wpms.html");
  assert.match(html, /<title>PHARMAFLOW \/ WPMS Case Study \| John Charles Sarwi, Developer<\/title>/);
  assert.match(html, /"@type":"SoftwareApplication"/);
  assert.match(html, /Next\.js 14/);
  assert.match(html, /Prisma ORM/);
  assert.match(html, /PostgreSQL/);
  assert.match(html, /https:\/\/wpms-ten\.vercel\.app\//);
  assert.match(html, /https:\/\/github\.com\/johncharlessarwi-dot\/wpms/);
  for (const asset of ["assets/projects/wpms-architecture.svg", "assets/projects/pharmaflow-animated-preview.svg", "assets/projects/pharmaflow-workflow.svg"]) {
    assert.ok(fs.existsSync(path.join(root, asset)), asset + " should exist");
  }
  assert.match(html, /No customer count, revenue impact or production adoption metric is claimed/);
});

test("portfolio project cards use one consistent status vocabulary", () => {
  const html = read("projects.html");
  const app = read("app.js");
  const badges = [...html.matchAll(/<span class="project-status [^"]+">([^<]+)<\/span>/g)];
  assert.equal(badges.length, 8, "all eight listed projects should have a status badge");
  const allowed = new Set(["LIVE", "DEMO", "IN DEVELOPMENT", "CONCEPT"]);
  for (const badge of badges) assert.ok(allowed.has(badge[1].trim()), "unexpected project status: " + badge[1]);
  assert.match(html, /WPMS Pharmacy ERP[\s\S]*?Read case study ↗/);
  assert.match(html, /https:\/\/github\.com\/johncharlessarwi-dot\/wpms/);
  assert.match(app, /caseStudyUrl:"\/wpms"/);
  assert.match(app, /caseStudyUrl:"\/bizflow-ai"/);
  assert.match(app, /url:r\?\.html_url\|\|p\.repo\|\|null/);
});

test("generated project links explicitly use noopener and noreferrer", () => {
  const app = read("app.js");
  assert.match(app, /rel="noopener noreferrer"/);
  assert.doesNotMatch(app, /rel="noreferrer"/);
});

test("homepage logo and official website card point to the correct destinations", () => {
  const html = read("index.html");
  assert.match(html, /<a class="brand" href="\/">/);
  assert.match(html, /href="https:\/\/johnonlineservices\.netlify\.app\/" target="_blank" rel="noopener noreferrer">Visit official website/);
  assert.doesNotMatch(html, /href="https:\/\/john-charles-sarwi-portfolio\.vercel\.app\/"[^>]*>Visit official website/);
});
