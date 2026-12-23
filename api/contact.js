const { randomBytes, createHmac } = require("node:crypto");

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const localRateBuckets = new Map();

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

function clean(value, max) {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max)
    : "";
}

function cleanMessage(value, max) {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ").trim().slice(0, max)
    : "";
}

function getClientIp(req) {
  const headers = req.headers || {};
  const forwarded = headers["x-forwarded-for"] || headers["X-Forwarded-For"];
  const realIp = headers["x-real-ip"] || headers["X-Real-IP"];
  const candidate = typeof forwarded === "string" ? forwarded.split(",")[0].trim()
    : typeof realIp === "string" ? realIp.trim()
      : "";
  return candidate && candidate.length <= 100 ? candidate : null;
}

function hashClientIp(ip) {
  const secret = process.env.RATE_LIMIT_HASH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.ORDER_WEBHOOK_SECRET ||
    "portfolio-contact-local-only";
  return createHmac("sha256", secret).update(ip || "unknown").digest("hex");
}

function allowLocalRateLimit(ipHash) {
  const now = Date.now();
  let bucket = localRateBuckets.get(ipHash);
  if (!bucket || now - bucket.windowStartedAt >= RATE_WINDOW_MS) {
    bucket = { windowStartedAt: now, count: 0 };
  }
  if (bucket.count >= RATE_LIMIT_MAX) return false;
  bucket.count += 1;
  localRateBuckets.set(ipHash, bucket);

  if (localRateBuckets.size > 5000) {
    for (const [key, value] of localRateBuckets) {
      if (now - value.windowStartedAt >= RATE_WINDOW_MS) localRateBuckets.delete(key);
    }
  }
  return true;
}

async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const siteKey = process.env.TURNSTILE_SITE_KEY;
  if (!secret && !siteKey) return { ok: true, configured: false };
  if (!secret || !siteKey) return { ok: false, configured: true, unavailable: true };
  if (!token) return { ok: false, configured: true };

  const params = new URLSearchParams({ secret, response: token });
  if (ip) params.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) return { ok: false, configured: true, unavailable: true };
  const result = await response.json().catch(() => ({}));
  return { ok: result.success === true, configured: true };
}

async function persistWithSupabase(submission, ipHash) {
  const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url && !key) return { configured: false };
  if (!url || !key) throw new Error("Supabase contact storage is partially configured.");

  const response = await fetch(url + "/rest/v1/rpc/submit_contact_submission", {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({ p_payload: submission, p_ip_hash: ipHash }),
    signal: AbortSignal.timeout(8000)
  });
  const result = await response.json().catch(() => null);
  const upstreamMessage = typeof result === "string" ? result : (result?.message || result?.hint || "");
  if (response.status === 429 || /rate[_ ]limit[_ ]exceeded/i.test(upstreamMessage)) {
    return { configured: true, rateLimited: true };
  }
  if (!response.ok) throw new Error("Supabase contact persistence failed.");
  return {
    configured: true,
    id: typeof result === "string" ? result : (result?.id || null)
  };
}

async function notifyByEmail(payload) {
  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const webhookSecret = process.env.ORDER_WEBHOOK_SECRET;
  if (!webhookUrl && !webhookSecret) return { configured: false, sent: false };
  if (!webhookUrl || !webhookSecret) return { configured: false, sent: false, misconfigured: true };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec\/?$/.test(webhookUrl)) {
    return { configured: false, sent: false, misconfigured: true };
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret: webhookSecret, ...payload }),
    redirect: "follow",
    signal: AbortSignal.timeout(8000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.ok !== true || result.orderId !== payload.orderId) {
    return { configured: true, sent: false };
  }
  return { configured: true, sent: true };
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
  if (parsedSize > 16 * 1024) return res.status(413).json({ error: "Enquiry payload is too large." });
  if (Object.keys(body).length === 0) return res.status(400).json({ error: "Enquiry cannot be empty." });

  const unsafeDirectional = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
  const contactFields = ["name", "email", "phone", "company", "service", "role", "message"];
  if (contactFields.some(key => typeof body[key] === "string" && unsafeDirectional.test(body[key]))) {
    return res.status(400).json({ error: "Unsupported directional characters in enquiry." });
  }

  // Honeypot: quietly accept bots without forwarding or storing their payload.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });

  const nameInput = body.name || "";
  const emailInput = body.email || "";
  if (nameInput.length > 100) return res.status(413).json({ error: "Name is too long." });
  if (emailInput.length > 160) return res.status(413).json({ error: "Email address is too long." });
  if (typeof body.email === "string" && /[\r\n]/.test(body.email)) return res.status(400).json({ error: "Invalid email address." });
  if (typeof body.name === "string" && /[\r\n]/.test(body.name)) return res.status(400).json({ error: "Invalid customer name." });
  if (typeof body.message === "string" && body.message.length > 4000) return res.status(413).json({ error: "Project description is too long." });
  if (typeof body.service === "string" && body.service.length > 100) return res.status(413).json({ error: "Service description is too long." });

  const optionalLimits = { phone: 40, company: 120, role: 120, budget: 100, timeline: 100, contactPreference: 40, turnstileToken: 2048, formStartedAt: 20 };
  if (Object.entries(optionalLimits).some(([key, max]) => typeof body[key] === "string" && body[key].length > max)) {
    return res.status(413).json({ error: "An optional enquiry field is too long." });
  }
  if (body.message !== undefined && typeof body.message !== "string") {
    return res.status(400).json({ error: "Project description must be text." });
  }

  const name = clean(body.name, 100);
  const email = clean(body.email, 160).toLowerCase();
  const phoneInput = clean(body.phone, 40);
  const compactPhone = phoneInput.replace(/[\s().-]/g, "");
  if (phoneInput && !/^(?:\+255|0)[67]\d{8}$/.test(compactPhone)) {
    return res.status(400).json({ error: "Enter a Tanzanian mobile number in +255, 06x or 07x format.", field: "phone" });
  }
  const phone = compactPhone ? (compactPhone.startsWith("0") ? "+255" + compactPhone.slice(1) : compactPhone) : "";
  const company = clean(body.company, 120);
  const inquiryType = clean(body.inquiryType, 20) || "business";
  const role = clean(body.role, 120);
  const service = clean(body.service, 100) || (inquiryType === "job" ? "Job opportunity" : "");
  const message = cleanMessage(body.message, 4000);
  const budget = clean(body.budget, 100);
  const timeline = clean(body.timeline, 100);
  const contactPreference = clean(body.contactPreference, 40);
  const turnstileToken = clean(body.turnstileToken, 2048);

  if (!["business", "job"].includes(inquiryType)) {
    return res.status(400).json({ error: "Choose a valid enquiry type." });
  }
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length < 10 ||
      (inquiryType === "business" && !service) || (inquiryType === "job" && !role)) {
    return res.status(400).json({
      error: inquiryType === "job"
        ? "Please provide your name, valid email, opportunity/role and a short message."
        : "Please provide a valid name, email, service and project description."
    });
  }

  // Reject implausibly fast submissions while keeping the honeypot silent.
  if (body.formStartedAt) {
    const startedAt = Number(body.formStartedAt);
    if (!Number.isFinite(startedAt) || startedAt <= 0) {
      return res.status(400).json({ error: "Please refresh the form and try again." });
    }
    const elapsed = Date.now() - startedAt;
    if (elapsed >= 0 && elapsed < 900) {
      return res.status(400).json({ error: "Please take a moment to review your enquiry before sending." });
    }
    if (elapsed < -5 * 60 * 1000) {
      return res.status(400).json({ error: "Please refresh the form and try again." });
    }
  }

  const ip = getClientIp(req);
  const ipHash = hashClientIp(ip || "unknown");
  try {
    const turnstile = await verifyTurnstile(turnstileToken, ip);
    if (!turnstile.ok) {
      return res.status(turnstile.unavailable ? 503 : 400).json({
        error: turnstile.unavailable
          ? "Spam protection is temporarily unavailable. Please try again shortly."
          : "Please complete the spam protection check."
      });
    }
  } catch {
    return res.status(503).json({ error: "Spam protection is temporarily unavailable. Please try again shortly." });
  }

  const orderId = "JOS-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") +
    "-" + randomBytes(4).toString("hex").slice(0, 8).toUpperCase();
  const submittedAt = new Date().toISOString();
  const submission = {
    order_id: orderId,
    inquiry_type: inquiryType,
    name,
    email,
    phone,
    company,
    service,
    role,
    message,
    budget,
    timeline,
    contact_preference: contactPreference,
    created_at: submittedAt
  };

  let persistence;
  try {
    persistence = await persistWithSupabase(submission, ipHash);
    if (persistence.rateLimited) {
      res.setHeader("Retry-After", "600");
      return res.status(429).json({ error: "Too many enquiries from this connection. Please try again in 10 minutes." });
    }
    if (!persistence.configured && ip && !allowLocalRateLimit(ipHash)) {
      res.setHeader("Retry-After", "600");
      return res.status(429).json({ error: "Too many enquiries from this connection. Please try again in 10 minutes." });
    }
  } catch {
    console.error("Contact database persistence failed.");
    return res.status(503).json({ error: "We could not save your enquiry right now. Please try again later." });
  }

  const emailPayload = {
    orderId,
    inquiryType,
    name,
    email,
    phone,
    company,
    service,
    role,
    budget,
    timeline,
    contactPreference,
    message,
    submittedAt
  };

  try {
    const notification = await notifyByEmail(emailPayload);
    if (notification.misconfigured) {
      if (!persistence.configured) {
        return res.status(503).json({ error: "Order email is not fully configured yet. Please email johncharlessarwi@gmail.com directly." });
      }
    }
    if (!notification.sent && !persistence.configured) {
      return res.status(502).json({ error: "We could not deliver your enquiry email. Please try again or contact us directly." });
    }
    if (!notification.sent && persistence.configured) {
      console.error("Contact submission saved; email notification was not delivered.");
    }
    if (!notification.configured && !persistence.configured) {
      return res.status(503).json({ error: "Order email is not fully configured yet. Please email johncharlessarwi@gmail.com directly." });
    }

    return res.status(200).json({
      ok: true,
      orderId,
      persistence: persistence.configured ? "supabase" : "apps-script",
      notificationSent: notification.sent
    });
  } catch {
    if (persistence.configured) {
      console.error("Contact submission saved; email notification failed.");
      return res.status(200).json({ ok: true, orderId, persistence: "supabase", notificationSent: false });
    }
    console.error("Order email delivery failed.");
    return res.status(502).json({ error: "Email delivery failed. Please try again later." });
  }
};
