const { createHash, randomBytes } = require("node:crypto");

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const contactRateLimits = new Map();

function getClientIp(req) {
  const headers = req.headers || {};
  const forwarded = headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) return forwarded.split(",")[0].trim().slice(0, 100);
  const realIp = headers["x-real-ip"];
  return typeof realIp === "string" ? realIp.trim().slice(0, 100) : "";
}

function checkRateLimit(req, now = Date.now()) {
  const ip = getClientIp(req);
  if (!ip) return { allowed: true, retryAfter: 0 };
  const key = createHash("sha256").update(ip).digest("hex");
  let bucket = contactRateLimits.get(key);
  if (!bucket || now - bucket.startedAt >= RATE_LIMIT_WINDOW_MS) {
    bucket = { startedAt: now, count: 0 };
    contactRateLimits.set(key, bucket);
  }
  if (bucket.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - bucket.startedAt)) / 1000)) };
  }
  bucket.count += 1;
  if (contactRateLimits.size > 5000) {
    for (const [entry, value] of contactRateLimits) {
      if (now - value.startedAt >= RATE_LIMIT_WINDOW_MS) contactRateLimits.delete(entry);
    }
  }
  return { allowed: true, retryAfter: 0 };
}


function readPlainRequestRecord(value) {
  try {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return null;
    if (Object.getOwnPropertySymbols(value).length) return null;
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const keys = Object.keys(descriptors);
    if (keys.length > 32) return null;
    const record = Object.create(null);
    for (const key of keys) {
      const descriptor = descriptors[key];
      if (!descriptor.enumerable || !Object.prototype.hasOwnProperty.call(descriptor, "value") || typeof descriptor.value !== "string") return null;
      record[key] = descriptor.value;
    }
    return record;
  } catch {
    return null;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  const contentType = req.headers && (req.headers["content-type"] || req.headers["Content-Type"]);
  if (!/^application\/json(?:\s*;|\s*$)/i.test(contentType || "")) {
    return res.status(415).json({ error: "Send the enquiry as JSON." });
  }
  const declaredLength = req.headers && Number(req.headers["content-length"]);
  if (Number.isFinite(declaredLength) && declaredLength > 16 * 1024) {
    return res.status(413).json({ error: "Enquiry payload is too large." });
  }
  if (typeof req.body === "string" && Buffer.byteLength(req.body, "utf8") > 16 * 1024) {
    return res.status(413).json({ error: "Enquiry payload is too large." });
  }
  let rawBody = req.body;
  if (typeof rawBody === "string") {
    try { rawBody = JSON.parse(rawBody); }
    catch { return res.status(400).json({ error: "Invalid enquiry data." }); }
  }
  const body = readPlainRequestRecord(rawBody);
  if (!body) return res.status(400).json({ error: "Invalid enquiry data." });
  let parsedSize;
  try { parsedSize = Buffer.byteLength(JSON.stringify(body), "utf8"); }
  catch { return res.status(400).json({ error: "Invalid enquiry data." }); }
  if (parsedSize > 16 * 1024) {
    return res.status(413).json({ error: "Enquiry payload is too large." });
  }
  if (Object.keys(body).length === 0) {
    return res.status(400).json({ error: "Enquiry cannot be empty." });
  }
  // Directional override marks can disguise contact details in notification emails.
  const unsafeDirectional = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
  const contactFields = ["name", "email", "phone", "company", "service", "budget", "timeline", "contactPreference", "message"];
  if (contactFields.some((key) => typeof body[key] === "string" && unsafeDirectional.test(body[key]))) {
    return res.status(400).json({ error: "Unsupported directional characters in enquiry." });
  }
  const clean = (value, max) => typeof value === "string" ? value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max) : "";
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });
  const limit = checkRateLimit(req);
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfter));
    return res.status(429).json({ error: "Too many enquiries. Please wait before trying again." });
  }
  const cleanMessage = (value, max) => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ").trim().slice(0, max) : "";
  if (typeof body.message === "string" && body.message.length > 4000) {
    return res.status(413).json({ error: "Project description is too long." });
  }
  if (typeof body.name === "string" && body.name.length > 100) {
    return res.status(413).json({ error: "Name is too long." });
  }
  if (typeof body.email === "string" && body.email.length > 160) {
    return res.status(413).json({ error: "Email address is too long." });
  }
  if (typeof body.email === "string" && /[\r\n]/.test(body.email)) {
    return res.status(400).json({ error: "Invalid email address." });
  }
  if (typeof body.name === "string" && /[\r\n]/.test(body.name)) {
    return res.status(400).json({ error: "Invalid customer name." });
  }
  if (typeof body.service === "string" && body.service.length > 100) {
    return res.status(413).json({ error: "Service description is too long." });
  }
  if (body.message !== undefined && typeof body.message !== "string") {
    return res.status(400).json({ error: "Project description must be text." });
  }
  const optionalLimits = { phone: 40, company: 120, budget: 100, timeline: 100, contactPreference: 40, role: 100, jobType: 40, portfolioUrl: 2048, turnstileToken: 2048 };
  if (Object.entries(optionalLimits).some(([key, max]) => typeof body[key] === "string" && body[key].length > max)) {
    return res.status(413).json({ error: "An optional enquiry field is too long." });
  }
  const name = clean(body.name, 100), email = clean(body.email, 160);
  const phone = clean(body.phone, 40), company = clean(body.company, 120);
  const service = clean(body.service, 100), budget = clean(body.budget, 100);
  const message = cleanMessage(body.message, 4000), timeline = clean(body.timeline, 100);
  const contactPreference = clean(body.contactPreference, 40);
  if (!name || !email || !service || message.length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: "Please provide a valid name, email, service and project description." });

  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const webhookSecret = process.env.ORDER_WEBHOOK_SECRET;
  if (!webhookUrl || !webhookSecret) {
    return res.status(503).json({ error: "Order email is not fully configured yet. Please email johncharlessarwi@gmail.com directly." });
  }

  // Never send the shared webhook secret to a non-Google endpoint.
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec\/?$/.test(webhookUrl)) {
    return res.status(503).json({ error: "Order delivery endpoint is misconfigured." });
  }

  const orderId = "JOS-" + new Date().toISOString().slice(0,10).replace(/-/g,"") + "-" + randomBytes(4).toString("hex").slice(0,8).toUpperCase();
  const payload = { secret: webhookSecret, orderId, name, email, phone, company, service, budget, timeline, contactPreference, message, submittedAt: new Date().toISOString() };
  try {
    const response = await fetch(webhookUrl, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload), redirect: "follow", signal: AbortSignal.timeout(8000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true || result.orderId !== orderId) return res.status(502).json({ error: "We could not deliver your order email. Please try again or contact us directly." });
    return res.status(200).json({ ok: true, orderId, persisted: databaseSaved });
  } catch (error) {
    console.error("Order email delivery failed.");
    return res.status(502).json({ error: "Email delivery failed. Please try again later." });
  }
};
