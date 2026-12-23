const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("WPMS case study has accessible page structure and unique SEO metadata", () => {
  const html = fs.readFileSync(path.join(root, "pharmaflow-wpms.html"), "utf8");
  assert.match(html, /<html lang="en">/);
  assert.equal((html.match(/<h1\b/gi) || []).length, 1);
  assert.match(html, /<main id="main-content"/);
  assert.match(html, /class="skip-link" href="#main-content"/);
  assert.match(html, /<title>WPMS Pharmacy ERP Case Study \| John Charles Sarwi<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/john-charles-sarwi-portfolio\.vercel\.app\/pharmaflow-wpms"/);
  assert.match(html, /name="description" content="[^"]{140,160}"/);
});

test("WPMS case study documents the requested stack, users, decisions and architecture", () => {
  const html = fs.readFileSync(path.join(root, "pharmaflow-wpms.html"), "utf8");
  for (const term of ["Next.js", "Prisma", "PostgreSQL", "FEFO", "POS", "barcode", "90-", "60-", "30-", "7-day", "Pharmacist", "Cashier", "Manager"]) {
    assert.ok(html.includes(term), "case study should include " + term);
  }
  assert.match(html, /role="img" aria-label="Architecture flow:/);
});

test("WPMS structured data identifies a SoftwareApplication and the live deployment", () => {
  const html = fs.readFileSync(path.join(root, "pharmaflow-wpms.html"), "utf8");
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match);
  const graph = JSON.parse(match[1])["@graph"];
  const app = graph.find(item => item["@type"] === "SoftwareApplication");
  assert.equal(app.name, "WPMS Pharmacy ERP");
  assert.equal(app.url, "https://wpms-ten.vercel.app/");
});

test("project cards use one consistent status vocabulary and link WPMS case study", () => {
  const projects = fs.readFileSync(path.join(root, "projects.html"), "utf8");
  for (const status of ["status-live", "status-demo", "status-development", "status-concept"]) {
    assert.ok(projects.includes(status), "project list should include " + status);
  }
  assert.match(projects, /href="\/pharmaflow-wpms">Read case study/);
  assert.ok(projects.indexOf("status-demo") < projects.indexOf("<h2>BizFlow AI</h2>"));
  const bizflow = fs.readFileSync(path.join(root, "bizflow-ai.html"), "utf8");
  assert.match(bizflow, /<small>STATUS<\/small><b>Demo<\/b>/);
  assert.doesNotMatch(bizflow, /CONCEPT PREVIEW/);
});

test("WPMS case study is discoverable in the XML sitemap", () => {
  const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  assert.match(sitemap, /https:\/\/john-charles-sarwi-portfolio\.vercel\.app\/pharmaflow-wpms/);
});
