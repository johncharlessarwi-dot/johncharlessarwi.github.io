const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const sitemapPath = path.join(root, "sitemap.xml");
const expectedOrigin = "https://john-charles-sarwi-portfolio.vercel.app";

test("sitemap URLs resolve to indexable pages with matching canonical URLs", () => {
  const xml = fs.readFileSync(sitemapPath, "utf8");
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

  assert.ok(locations.length > 0, "sitemap.xml must contain at least one URL");
  assert.equal(new Set(locations).size, locations.length, "sitemap URLs must be unique");

  for (const location of locations) {
    const url = new URL(location);
    assert.equal(url.origin, expectedOrigin, "sitemap URLs must use the canonical site origin");

    const route = url.pathname === "/" ? "index" : url.pathname.replace(/^\//, "");
    assert.ok(!route.endsWith(".html"), "sitemap should use clean URLs");
    const pagePath = path.join(root, route + ".html");

    assert.ok(fs.existsSync(pagePath), location + " must map to an existing HTML page");

    const html = fs.readFileSync(pagePath, "utf8");
    const canonical = html.match(
      /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i
    )?.[1];
    const robots = html.match(
      /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i
    )?.[1] || "";

    assert.equal(canonical, location, pagePath + " canonical must match its sitemap URL");
    assert.doesNotMatch(robots, /noindex/i, pagePath + " must be indexable if listed in sitemap");
  }
});
