const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("privacy policy accurately describes current enquiry delivery and storage", () => {
  const privacy = fs.readFileSync(path.join(root, "privacy.html"), "utf8");
  const appsScript = fs.readFileSync(path.join(root, "google-apps-script", "Code.gs"), "utf8");
  assert.match(privacy, /Vercel-hosted contact endpoint/);
  assert.match(privacy, /Google Apps Script delivery service/);
  assert.match(privacy, /does not write full enquiry records to a dedicated database/);
  assert.match(privacy, /order reference and timestamp/);
  assert.match(privacy, /mailbox provider's retention and deletion settings/);
  assert.match(appsScript, /GmailApp\.sendEmail/);
  assert.match(appsScript, /ORDER_DONE_/);
  assert.doesNotMatch(privacy, /stored securely in our database/i);
});
