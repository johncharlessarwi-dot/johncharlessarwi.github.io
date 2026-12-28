const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const profilePages = ["about.html", "software-developer-tanzania.html"];

function readJsonLdDocuments(html, page) {
  const scripts = [...html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  )];

  assert.ok(scripts.length > 0, page + " must include JSON-LD");
  return scripts.map((match) => JSON.parse(match[1]));
}

function includesType(value, expected) {
  return (Array.isArray(value) ? value : [value]).includes(expected);
}

test("every ProfilePage declares a typed Person mainEntity", () => {
  for (const page of profilePages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const documents = readJsonLdDocuments(html, page);
    const graph = documents.flatMap((document) =>
      Array.isArray(document["@graph"]) ? document["@graph"] : [document]
    );
    const profiles = graph.filter((node) => includesType(node["@type"], "ProfilePage"));

    assert.ok(profiles.length > 0, page + " must expose a ProfilePage node");

    for (const profile of profiles) {
      assert.ok(
        profile.mainEntity && typeof profile.mainEntity === "object",
        page + " ProfilePage must define mainEntity"
      );
      assert.ok(
        includesType(profile.mainEntity["@type"], "Person"),
        page + " ProfilePage mainEntity must explicitly be typed as Person"
      );
      assert.equal(
        profile.mainEntity.name,
        "John Charles Sarwi",
        page + " ProfilePage mainEntity must identify the profile owner"
      );
    }
  }
});

test("profile page canonicals match their ProfilePage structured data URLs", () => {
  for (const page of profilePages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const canonical = html.match(
      /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i
    )?.[1];
    const graph = readJsonLdDocuments(html, page).flatMap((document) =>
      Array.isArray(document["@graph"]) ? document["@graph"] : [document]
    );
    const profile = graph.find((node) => includesType(node["@type"], "ProfilePage"));

    assert.ok(canonical, page + " must have a canonical URL");
    assert.equal(profile?.url, canonical, page + " canonical must match ProfilePage.url");
  }
});

test("homepage declares the Open Graph locale only once", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const localeTags = html.match(/<meta[^>]+property=["']og:locale["'][^>]*>/gi) || [];

  assert.equal(localeTags.length, 1, "index.html must not duplicate og:locale");
});
