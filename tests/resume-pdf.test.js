const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("resume page offers a real downloadable PDF CV", () => {
  const html = fs.readFileSync(path.join(root, "resume.html"), "utf8");
  const pdfPath = path.join(root, "assets", "John-Charles-Sarwi-CV.pdf");
  assert.match(html, /href="\/assets\/John-Charles-Sarwi-CV\.pdf" download/);
  assert.ok(fs.existsSync(pdfPath), "PDF asset should exist in the repository");
  const pdf = fs.readFileSync(pdfPath);
  assert.equal(pdf.subarray(0, 5).toString("ascii"), "%PDF-");
});

test("resume education and skills match the current portfolio facts", () => {
  const html = fs.readFileSync(path.join(root, "resume.html"), "utf8");
  for (const value of ["MWECAU", "Second-year student", "First-semester GPA", "3.7", "Next.js", "TypeScript", "PostgreSQL", "Prisma", "Supabase"]) {
    assert.ok(html.includes(value), "resume should include " + value);
  }
  assert.doesNotMatch(html, /MySQL|MongoDB/);
  assert.match(html, /HANDS-ON PROJECT EXPERIENCE/);
  assert.match(html, /WORKING \/ FOUNDATIONAL KNOWLEDGE/);
});

test("resume keeps the professional name, job title and Moshi location", () => {
  const html = fs.readFileSync(path.join(root, "resume.html"), "utf8");
  assert.match(html, /JOHN CHARLES SARWI/);
  assert.match(html, /SOFTWARE DEVELOPER/);
  assert.match(html, /Moshi, Tanzania/);
});
