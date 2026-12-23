const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("package scripts pin ESLint, Prettier and Playwright tooling", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.equal(pkg.scripts.test, "node --test tests/*.test.js");
  assert.equal(pkg.scripts.lint, "eslint . --max-warnings=0");
  assert.equal(pkg.scripts["format:check"].includes("prettier --check"), true);
  assert.equal(pkg.scripts["test:e2e"], "playwright test");
  assert.equal(pkg.scripts["check:links"], "node --test tests/internal-links.test.js tests/external-links-security.test.js");
  assert.equal(pkg.devDependencies["@playwright/test"], "1.57.0");
  assert.equal(pkg.devDependencies.eslint, "10.17.0");
  assert.equal(pkg.devDependencies.prettier, "3.7.4");
});

test("quality workflow runs lint, formatting, Node tests and Playwright", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/quality.yml"), "utf8");
  for (const step of ["npm install", "npm run lint", "npm run format:check", "npm test", "playwright install", "npm run test:e2e"]) {
    assert.ok(workflow.includes(step), "quality workflow should run " + step);
  }
});

test("Dependabot tracks npm packages and GitHub Actions weekly", () => {
  const dependabot = fs.readFileSync(path.join(root, ".github/dependabot.yml"), "utf8");
  assert.match(dependabot, /package-ecosystem: npm/);
  assert.match(dependabot, /package-ecosystem: github-actions/);
  assert.match(dependabot, /interval: weekly/);
});

test("README documents repository structure, local workflow and deployment decisions", () => {
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  for (const heading of ["## Repository structure", "## Run locally", "## Quality and delivery checks", "## Architecture decisions", "## Contact enquiry database rollout"]) {
    assert.ok(readme.includes(heading), "README should include " + heading);
  }
});
