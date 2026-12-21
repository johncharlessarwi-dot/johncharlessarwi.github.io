const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("home profile image offers right-sized responsive sources", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const profileImage = html.match(/<img[^>]+alt="John Charles Sarwi"[^>]*>/)?.[0];

  assert.ok(profileImage, "profile image should be present in the home hero");
  assert.match(profileImage, /srcset="[^"]*size=80 1x,[^"]*size=160 2x"/);
  assert.match(profileImage, /sizes="76px"/);
  assert.match(profileImage, /width="76" height="76"/);
  assert.match(profileImage, /fetchpriority="high"/);
});
