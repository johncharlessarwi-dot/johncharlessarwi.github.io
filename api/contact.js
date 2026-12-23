const { randomBytes, createHmac } = require("node:crypto");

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
  const optionalLimits = { phone: 40, company: 120, budget: 100, timeline: 100, contactPreference: 40 };
  if (Object.entries(optionalLimits).some(([key, max]) => typeof body[key] === "string" && body[key].length > max)) {
    return res.status(413).json({ error: "An optional enquiry field is too long." });
  }
  const name = clean(body.name, 100), email = clean(body.email, 160);
  const phoneInput = clean(body.phone, 40);
  const compactPhone = phoneInput.replace(/[\s().-]/g, "");
  if (phoneInput && !/^(?:\+255|0)[67]\d{8}$/.test(compactPhone)) {
    return res.status(400).json({ error: "Enter a Tanzanian mobile number in +255, 06x or 07x format.", field: "phone" });
  }
  const phone = compactPhone ? (compactPhone.startsWith("0") ? "+255" + compactPhone.slice(1) : compactPhone) : "";
  const company = clean(body.company, 120);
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

  const supabaseUrl = process.env.SUPABASE_URL || "";
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const databaseRequired = process.env.PORTFOLIO_ENQUIRY_DATABASE_REQUIRED === "true";
  const databaseConfigured = Boolean(supabaseUrl && supabaseServiceRoleKey);
  if (Boolean(supabaseUrl) !== Boolean(supabaseServiceRoleKey)) {
    return res.status(503).json({ error: "Enquiry database is not fully configured." });
  }
  if (databaseRequired && !databaseConfigured) {
    return res.status(503).json({ error: "Enquiry storage is not configured yet. Please try again later or email johncharlessarwi@gmail.com directly." });
  }
  let databaseEndpoint = "";
  if (databaseConfigured) {
    try {
      const parsedDatabaseUrl = new URL(supabaseUrl);
      if (parsedDatabaseUrl.protocol !== "https:" || !parsedDatabaseUrl.hostname.endsWith(".supabase.co")) {
        return res.status(503).json({ error: "Enquiry database endpoint is misconfigured." });
      }
      databaseEndpoint = parsedDatabaseUrl.origin;
    } catch {
      return res.status(503).json({ error: "Enquiry database endpoint is misconfigured." });
    }
  }

  const orderId = "JOS-" + new Date().toISOString().slice(0,10).replace(/-/g,"") + "-" + randomBytes(4).toString("hex").slice(0,8).toUpperCase();
  const submittedAt = new Date().toISOString();
  const payload = { secret: webhookSecret, orderId, name, email, phone, company, service, budget, timeline, contactPreference, message, submittedAt };
  try {
    if (databaseConfigured) {
      const forwardedFor = req.headers?.["x-forwarded-for"] || req.headers?.["X-Forwarded-For"] || "";
      const clientIp = String(forwardedFor).split(",")[0].trim() ||
        String(req.headers?.["x-real-ip"] || req.headers?.["X-Real-IP"] || "").trim();
      if (!clientIp) {
        if (databaseRequired) return res.status(503).json({ error: "Unable to verify this request. Please try again later." });
      } else {
        const fingerprint = createHmac("sha256", webhookSecret).update(clientIp).digest("hex");
        const rateResponse = await fetch(databaseEndpoint + "/rest/v1/rpc/consume_portfolio_enquiry_rate_limit", {
          method: "POST",
          headers: {
            apikey: supabaseServiceRoleKey,
            Authorization: "Bearer " + supabaseServiceRoleKey,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ p_fingerprint_hash: fingerprint, p_limit: 3, p_window_seconds: 600 }),
          signal: AbortSignal.timeout(8000)
        });
        if (!rateResponse.ok) {
          console.error("Portfolio enquiry rate-limit check failed.");
          return res.status(503).json({ error: "We could not verify your request safely. Please try again shortly." });
        }
        const rateAllowed = await rateResponse.json().catch(() => false);
        if (rateAllowed !== true) {
          res.setHeader("Retry-After", "600");
          return res.status(429).json({ error: "Too many enquiries from this connection. Please wait a few minutes before trying again." });
        }
      }

      const databaseResponse = await fetch(databaseEndpoint + "/rest/v1/portfolio_enquiries", {
        method: "POST",
        headers: {
          apikey: supabaseServiceRoleKey,
          Authorization: "Bearer " + supabaseServiceRoleKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          order_id: orderId,
          name,
          email,
          phone: phone || null,
          service,
          message,
          notification_status: "pending",
          submitted_at: submittedAt
        }),
        signal: AbortSignal.timeout(8000)
      });
      if (!databaseResponse.ok) {
        console.error("Portfolio enquiry persistence failed.");
        return res.status(503).json({ error: "We could not save your enquiry securely. Please try again shortly." });
      }
    }

    const response = await fetch(webhookUrl, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload), redirect: "follow", signal: AbortSignal.timeout(8000)
    });
    const responseContentType = response.headers?.get?.("content-type") || "unknown";
    const responseText = await response.text();
    let result = null;
    try {
      result = JSON.parse(responseText);
    } catch {
      // Apps Script can return an HTML sign-in/error page when its Web App
      // deployment is inaccessible or outdated. Never log the response body.
    }
    if (!result || typeof result !== "object" || Array.isArray(result)) {
      console.error("Google Apps Script returned an invalid response: " + JSON.stringify({
        httpStatus: response.status,
        contentType: responseContentType,
        reason: "non_json_response"
      }));
      return res.status(502).json({ error: "We could not deliver your order email. Please try again or contact us directly." });
    }
    if (!response.ok || result.ok !== true || result.orderId !== orderId) {
      const knownScriptErrors = new Set([
        "Unauthorized", "Invalid payload", "Invalid order reference", "Invalid customer email",
        "Excessive customer field length", "Invalid email display fields",
        "Unsupported directional control", "Order is busy", "Order processing failed"
      ]);
      const reason = !response.ok ? "http_error" :
        result.ok !== true ? "script_rejected" : "order_reference_mismatch";
      console.error("Google Apps Script did not confirm the project order: " + JSON.stringify({
        httpStatus: response.status,
        contentType: responseContentType,
        reason,
        scriptError: knownScriptErrors.has(result.error) ? result.error : "unclassified"
      }));
      return res.status(502).json({ error: "We could not deliver your order email. Please try again or contact us directly." });
    }
    if (databaseConfigured) {
      try {
        await fetch(databaseEndpoint + "/rest/v1/portfolio_enquiries?order_id=eq." + encodeURIComponent(orderId), {
          method: "PATCH",
          headers: {
            apikey: supabaseServiceRoleKey,
            Authorization: "Bearer " + supabaseServiceRoleKey,
            "Content-Type": "application/json",
            Prefer: "return=minimal"
          },
          body: JSON.stringify({ notification_status: "sent" }),
          signal: AbortSignal.timeout(5000)
        });
      } catch {
        // The enquiry is safely stored and the email was accepted; keep success even if status sync fails.
        console.error("Portfolio enquiry notification status sync failed.");
      }
    }
    return res.status(200).json({ ok: true, orderId });
  } catch (error) {
    console.error("Order email delivery failed.");
    return res.status(502).json({ error: "Email delivery failed. Please try again later." });
  }
};
