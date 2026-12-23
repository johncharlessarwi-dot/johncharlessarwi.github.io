const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".pdf": "application/pdf"
};

function send(req, res, status, type, body, cache = "no-store") {
  const payload = Buffer.isBuffer(body) ? body : Buffer.from(body);
  res.statusCode = status;
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", cache);
  const acceptsGzip = /\bgzip\b/.test(req.headers["accept-encoding"] || "") && /text\/|application\/(json|javascript|xml)/.test(type);
  if (acceptsGzip) {
    res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Vary", "Accept-Encoding");
    zlib.gzip(payload, (error, compressed) => {
      if (error) { res.statusCode = 500; return res.end(); }
      res.setHeader("Content-Length", compressed.length);
      res.end(compressed);
    });
    return;
  }
  res.setHeader("Content-Length", payload.length);
  res.end(payload);
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(req, res, 405, "text/plain; charset=utf-8", "Method not allowed");
  }
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (pathname === "/api/github") {
    return send(req, res, 200, "application/json; charset=utf-8",
      JSON.stringify({ profile: null, repos: [], events: [], commits: {}, staleFallback: true, message: "Preview fixture: GitHub API is intentionally stubbed." }),
      "public, s-maxage=1800, stale-while-revalidate=3600");
  }
  if (pathname === "/api/deployments") {
    return send(req, res, 200, "application/json; charset=utf-8",
      JSON.stringify({ unavailable: true, deployments: [] }));
  }
  if (pathname === "/api/site-meta") {
    return send(req, res, 200, "application/json; charset=utf-8",
      JSON.stringify({ lastUpdated: "2026-12-21T00:00:00Z", source: "preview-fixture" }),
      "public, s-maxage=1800, stale-while-revalidate=86400");
  }
  if (pathname === "/api/contact-config") {
    return send(req, res, 200, "application/json; charset=utf-8",
      JSON.stringify({ turnstileSiteKey: null }),
      "private, max-age=300");
  }
  if (pathname === "/_vercel/insights/script.js") {
    return send(req, res, 200, "text/javascript; charset=utf-8",
      "window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};");
  }

  let target = path.resolve(root, "." + decodeURIComponent(pathname));
  if (pathname.endsWith("/")) {
    target = path.join(target, "index.html");
  } else if (!path.extname(target) && fs.existsSync(target + ".html")) {
    // Mirror Vercel cleanUrls locally so browser tests exercise production routes.
    target += ".html";
  } else if (!path.extname(target) && fs.existsSync(path.join(target, "index.html"))) {
    target = path.join(target, "index.html");
  }
  if (!target.startsWith(root + path.sep) && target !== path.join(root, "index.html")) {
    return send(req, res, 403, "text/plain; charset=utf-8", "Forbidden");
  }
  fs.readFile(target, (error, file) => {
    if (error) return send(req, res, 404, "text/plain; charset=utf-8", "Not found");
    const ext = path.extname(target).toLowerCase();
    const cache = ext === ".css" || ext === ".js"
      ? "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800"
      : "public, max-age=0, s-maxage=86400";
    send(req, res, 200, types[ext] || "application/octet-stream", file, cache);
  });
});

if (require.main === module) {
  server.listen(port, "127.0.0.1", () => process.stdout.write("Lighthouse preview server listening on " + port + "\n"));
}

module.exports = server;
