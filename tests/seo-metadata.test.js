const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const pages = [
  "index.html", "about.html", "projects.html", "updates.html", "services.html",
  "pricing.html", "resume.html", "contact.html", "bizflow-ai.html",
  "software-developer-tanzania.html", "custom-software-development-tanzania.html",
  "privacy.html", "terms.html"
];
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("indexable pages have unique 50-60 character titles and 140-160 character descriptions", () => {
  const titles = [];
  const canonicals = [];
  for (const page of pages) {
    const html = read(page);
    const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "";
    const description = (html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || "";
    const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/i) || [])[1] || "";
    const decodedTitle = title.replace(/&amp;/g, "&");
    assert.ok(decodedTitle.length >= 50 && decodedTitle.length <= 60, page + " title length: " + decodedTitle.length);
    assert.ok(description.length >= 140 && description.length <= 160, page + " description length: " + description.length);
    assert.ok(canonical && !canonical.endsWith(".html"), page + " canonical must use a clean URL");
    titles.push(decodedTitle);
    canonicals.push(canonical);
  }
  assert.equal(new Set(titles).size, pages.length, "SEO titles must be unique");
  assert.equal(new Set(canonicals).size, pages.length, "canonical URLs must be unique");
});

test("every indexable page shares consistent 1200x630 social metadata and local icons", () => {
  for (const page of pages) {
    const html = read(page);
    const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "";
    const description = (html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || "";
    assert.match(html, /name="twitter:card" content="summary_large_image"/, page);
    assert.ok(html.includes('name="twitter:title" content="' + title + '"'), page + " Twitter title should match title");
    assert.ok(html.includes('name="twitter:description" content="' + description + '"'), page + " Twitter description should match description");
    assert.ok(html.includes('property="og:image" content="https://john-charles-sarwi-portfolio.vercel.app/assets/og-image.jpg"'), page);
    assert.ok(html.includes('property="og:image:width" content="1200"'), page);
    assert.ok(html.includes('property="og:image:height" content="630"'), page);
    assert.ok(html.includes('property="og:image:type" content="image/jpeg"'), page);
    assert.ok(html.includes('href="/assets/favicon.svg"'), page);
    assert.ok(html.includes('href="/assets/favicon.ico"'), page);
    assert.ok(html.includes('href="/assets/apple-touch-icon.png"'), page);
  }
});

test("portfolio pages load self-hosted WOFF2 fonts without Google Fonts preconnects", () => {
  for (const page of pages.filter(page => page !== "resume.html")) {
    const html = read(page);
    assert.ok(html.includes('href="/assets/fonts/fonts.css"'), page + " must load local font CSS");
    assert.ok(!html.includes("fonts.googleapis.com"), page + " must not request Google Fonts CSS");
    assert.ok(!html.includes("fonts.gstatic.com"), page + " must not preconnect to Google font files");
  }
  const downloader = read("scripts/download-fonts.js");
  assert.match(downloader, /font-display:swap/);
  assert.match(downloader, /Manrope/);
  assert.match(downloader, /DM Mono/);
  assert.ok(fs.existsSync(path.join(root, "assets", "fonts", "fonts.css")));
  for (const font of ["manrope-400-latin.woff2", "manrope-700-latin.woff2", "manrope-800-latin.woff2", "dm-mono-400-latin.woff2"]) {
    assert.ok(fs.existsSync(path.join(root, "assets", "fonts", font)), "missing self-hosted font " + font);
  }
  assert.ok(fs.existsSync(path.join(root, "assets", "og-image.jpg")), "rendered Open Graph JPEG must be committed");
});

test("clean URL routing, sitemap and robots configuration agree", () => {
  const vercel = JSON.parse(read("vercel.json"));
  const sitemap = read("sitemap.xml");
  const robots = read("robots.txt");
  assert.equal(vercel.cleanUrls, true);
  assert.doesNotMatch(sitemap, /\.html/);
  for (const page of ["/", "/about", "/projects", "/updates", "/services", "/pricing", "/resume", "/contact", "/bizflow-ai", "/software-developer-tanzania", "/custom-software-development-tanzania"]) {
    assert.ok(sitemap.includes("https://john-charles-sarwi-portfolio.vercel.app" + page), "missing clean sitemap route " + page);
  }
  assert.ok(robots.includes("Disallow: /api/"));
  assert.ok(robots.includes("Disallow: /thank-you"));
});

test("social artwork source has an exact 1200x630 viewBox and renderer enforces raster dimensions", () => {
  const svg = read("assets/og-image.svg");
  const renderer = read("scripts/render-og-image.js");
  assert.match(svg, /width="1200" height="630" viewBox="0 0 1200 630"/);
  assert.match(renderer, /resize\(1200, 630/);
  assert.match(renderer, /info\.width !== 1200/);
  assert.match(renderer, /info\.height !== 630/);
});

test("homepage and BizFlow AI publish truthful service and software application schema", () => {
  const parseGraph = page => {
    const html = read(page);
    const marker = '<script type="application/ld+json">';
    const start = html.indexOf(marker);
    const end = html.indexOf("</script>", start);
    return JSON.parse(html.slice(start + marker.length, end))["@graph"];
  };
  const homeGraph = parseGraph("index.html");
  const service = homeGraph.find(item => item["@type"] === "ProfessionalService");
  assert.ok(service, "homepage should describe the local professional service");
  assert.equal(service.name, "JOHN ONLINE SERVICES AND APPLICATIONS");
  assert.equal(service.address.addressLocality, "Moshi");
  assert.equal(service.address.addressCountry, "TZ");

  const bizFlowGraph = parseGraph("bizflow-ai.html");
  const application = bizFlowGraph.find(item => item["@type"] === "SoftwareApplication");
  assert.ok(application, "BizFlow AI page should describe the web application");
  assert.equal(application.name, "BizFlow AI");
  assert.equal(application.operatingSystem, "Web");
  assert.equal(application.url, "https://bizflow-ai-xi.vercel.app/");
});
