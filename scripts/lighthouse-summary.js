const fs = require("node:fs");
const path = require("node:path");

const directory = process.argv[2] || "lighthouse-reports";
const files = fs.readdirSync(directory).filter(file => file.endsWith(".json")).sort();
if (!files.length) {
  console.error("No Lighthouse JSON reports were found.");
  process.exitCode = 1;
} else {
  console.log("| Page | Performance | Accessibility | Best Practices | SEO | LCP | CLS |");
  console.log("|---|---:|---:|---:|---:|---:|---:|");
  for (const file of files) {
    const report = JSON.parse(fs.readFileSync(path.join(directory, file), "utf8"));
    const categories = report.categories || {};
    const audits = report.audits || {};
    const score = key => Number.isFinite(categories[key]?.score) ? Math.round(categories[key].score * 100) : "n/a";
    const lcp = audits["largest-contentful-paint"]?.numericValue;
    const cls = audits["cumulative-layout-shift"]?.numericValue;
    console.log("| " + file.replace(/\.json$/, "") + " | " + score("performance") + " | " + score("accessibility") + " | " + score("best-practices") + " | " + score("seo") + " | " + (Number.isFinite(lcp) ? (lcp / 1000).toFixed(2) + "s" : "n/a") + " | " + (Number.isFinite(cls) ? cls.toFixed(3) : "n/a") + " |");
    const failed = Object.values(audits).filter(audit => audit && audit.score !== null && audit.score < 0.9 && ["performance", "accessibility"].some(category => (categories[category]?.auditRefs || []).some(ref => ref.id === audit.id)));
    for (const audit of failed.slice(0, 8)) console.log("  - " + audit.id + ": " + audit.title + (audit.displayValue ? " (" + audit.displayValue + ")" : ""));
  }
}
