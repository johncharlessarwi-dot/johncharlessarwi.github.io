const fs = require("node:fs");

const file = process.argv[2] || "axe-reports/axe.json";
const input = JSON.parse(fs.readFileSync(file, "utf8"));
const reports = Array.isArray(input) ? input : [input];
let totalViolations = 0;
let totalAffectedNodes = 0;

console.log("| Page | Violations | Affected nodes |");
console.log("|---|---:|---:|");
for (const report of reports) {
  const violations = Array.isArray(report.violations) ? report.violations : [];
  const page = report.url || report.pageUrl || report.testUrl || "Scanned page";
  const nodes = violations.reduce((sum, item) => sum + (item.nodes?.length || 0), 0);
  totalViolations += violations.length;
  totalAffectedNodes += nodes;
  console.log("| " + page + " | " + violations.length + " | " + nodes + " |");
  for (const item of violations) {
    console.log("  - " + (item.impact || "unrated") + " · " + item.id + ": " + item.help + " (" + (item.nodes?.length || 0) + " nodes)");
  }
}
console.log("\nTotal axe violations: " + totalViolations + " · affected nodes: " + totalAffectedNodes);
