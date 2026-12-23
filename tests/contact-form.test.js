const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("project enquiry form asks only for essential details", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const form = html.match(/<form id="project-form"[\s\S]*?<\/form>/)?.[0] || "";
  assert.ok(form, "homepage project form should exist");
  for (const field of ["name", "email", "phone", "service", "message", "website", "inquiryType", "turnstileToken"]) {
    assert.match(form, new RegExp('name="' + field + '"'));
  }
  for (const removed of ["company", "budget", "timeline", "contactPreference"]) {
    assert.doesNotMatch(form, new RegExp('name="' + removed + '"'));
  }
  for (const field of ["name", "email", "phone", "service", "message"]) {
    assert.match(form, new RegExp('data-error-for="' + field + '"'));
  }
  assert.match(form, /minlength="10"/);
});

test("client and server validate Tanzania mobile prefixes and normalize local numbers", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const api = fs.readFileSync(path.join(root, "api/contact.js"), "utf8");
  assert.match(app, /validateTanzanianPhone/);
  assert.match(app, /\(\?:\\\+255\|0\)\[67\]/);
  assert.match(api, /\(\?:\\\+255\|0\)\[67\]/);
  assert.match(api, /compactPhone\.startsWith\("0"\)\s*\?\s*"\+255"/);
});

test("successful project enquiries emit a conversion event and redirect to a noindex thank-you page", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const analytics = fs.readFileSync(path.join(root, "analytics.js"), "utf8");
  const thankYou = fs.readFileSync(path.join(root, "thank-you.html"), "utf8");
  assert.match(app, /jos:project-form-success/);
  assert.match(app, /\/thank-you\?ref=/);
  assert.match(analytics, /jos_project_form_success/);
  assert.match(analytics, /jos_thank_you_view/);
  assert.match(thankYou, /name="robots" content="noindex,nofollow"/);
  assert.match(thankYou, /JOS-\\d\{8\}-\[A-F0-9\]\{8\}/);
});

test("WhatsApp CTAs receive page-specific prefilled messages and analytics avoid query strings", () => {
  const analytics = fs.readFileSync(path.join(root, "analytics.js"), "utf8");
  assert.match(analytics, /whatsappMessages/);
  for (const page of ["/services", "/projects", "/pricing", "/contact"]) {
    assert.ok(analytics.includes('"' + page + '"'), "missing WhatsApp context for " + page);
  }
  assert.match(analytics, /url\.origin \+ url\.pathname/);
  assert.match(analytics, /window\.va\("event"/);
  assert.match(analytics, /jos_whatsapp_click/);
  assert.match(analytics, /jos_business_enquiry_click/);
  assert.match(analytics, /jos_job_opportunity_click/);
});

test("business contact routes keep WhatsApp distinct from career email enquiries", () => {
  const html = fs.readFileSync(path.join(root, "contact.html"), "utf8");
  assert.match(html, /CAREER & COLLABORATION[\s\S]*?mailto:johncharlessarwi@gmail\.com\?subject=Software/);
  assert.match(html, /BUSINESS ENQUIRIES[\s\S]*?wa\.me\/255698170989/);
  assert.match(html, /class="primary" href="https:\/\/wa\.me\/255698170989/);
  assert.match(html, /mailto:johncharlessarwi@gmail\.com\?subject=Software[^"]*" data-cta-type="job"/);
  assert.match(html, /wa\.me\/255698170989" data-cta-type="business"/);
});

test("contact page has a separate minimal job-opportunity form", () => {
  const html = fs.readFileSync(path.join(root, "contact.html"), "utf8");
  const form = html.match(/<form id="job-form"[\s\S]*?<\/form>/)?.[0] || "";
  assert.ok(form, "job opportunity form should exist on contact page");
  assert.match(form, /name="inquiryType" value="job"/);
  assert.match(form, /name="role" required/);
  assert.match(form, /name="name"[^>]*required/);
  assert.match(form, /name="email" type="email"[^>]*required/);
  assert.match(form, /name="message" required minlength="10"/);
  assert.match(html, /src="\.\/contact\.js" defer/);
  assert.match(html, /id="job-form-status" role="status" aria-live="polite"/);
  const analytics = fs.readFileSync(path.join(root, "analytics.js"), "utf8");
  assert.match(analytics, /jos_job_form_start/);
  assert.match(analytics, /jos_job_form_success/);
  const thankYou = fs.readFileSync(path.join(root, "thank-you.html"), "utf8");
  assert.match(thankYou, /Your enquiry has been received/);
  assert.doesNotMatch(thankYou, /Your project enquiry has been received/);
});
