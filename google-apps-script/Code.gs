function doPost(e) {
  try {
    var rawBody = (e && e.postData && e.postData.contents) || "{}";
    if (typeof rawBody !== "string" || rawBody.length > 20000) {
      return output({ ok: false, error: "Invalid payload" });
    }
    var data = JSON.parse(rawBody);
    var props = PropertiesService.getScriptProperties();
    var expected = props.getProperty("ORDER_WEBHOOK_SECRET") || "";
    if (!expected || data.secret !== expected) return output({ ok: false, error: "Unauthorized" });

    ["orderId", "name", "email", "service", "message"].forEach(function (key) {
      if (!String(data[key] || "").trim()) throw new Error("Missing required field: " + key);
    });
    if (typeof data.orderId !== "string" || !/^JOS-\d{8}-[A-F0-9]{8}$/.test(data.orderId)) {
      throw new Error("Invalid order reference");
    }
    if (typeof data.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      throw new Error("Invalid customer email");
    }
    if (data.email.length > 160 || typeof data.message !== "string" || data.message.length > 4000) {
      throw new Error("Excessive customer field length");
    }

    var inquiryType = data.inquiryType === "job" ? "job" : "business";
    if (inquiryType === "job" && !String(data.role || "").trim()) throw new Error("Missing job role");
    if (inquiryType === "business" && !String(data.phone || "").trim()) throw new Error("Missing business phone");
    if (data.phone && !/^(?:\+255|0)[67]\d{8}$/.test(String(data.phone).replace(/[\s().-]/g, ""))) {
      throw new Error("Invalid Tanzanian phone");
    }
    if (data.portfolioUrl) {
      var portfolioUrl = new URL(data.portfolioUrl);
      if (portfolioUrl.protocol !== "https:" || data.portfolioUrl.length > 2048) throw new Error("Invalid portfolio URL");
    }

    // Validate mail subject and display-name fields independently of the website.
    if (typeof data.service !== "string" || data.service.length > 100 || /[\r\n]/.test(data.service) ||
        typeof data.name !== "string" || data.name.length > 100 || /[\r\n]/.test(data.name)) {
      throw new Error("Invalid email display fields");
    }

    var visibleFields = ["name", "email", "phone", "company", "service", "budget", "timeline",
      "contactPreference", "inquiryType", "role", "jobType", "portfolioUrl", "message"];
    var unsafeDirectional = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
    if (visibleFields.some(function (field) {
      return typeof data[field] === "string" && unsafeDirectional.test(data[field]);
    })) {
      throw new Error("Unsupported directional control");
    }

    var optionalLimits = {
      phone: 40, company: 120, budget: 100, timeline: 100, contactPreference: 40,
      role: 100, jobType: 40, portfolioUrl: 2048
    };
    Object.keys(optionalLimits).forEach(function (field) {
      if (data[field] !== undefined &&
          (typeof data[field] !== "string" || data[field].length > optionalLimits[field])) {
        throw new Error("Invalid optional field");
      }
    });

    var inbox = props.getProperty("ORDER_INBOX") || "johncharlessarwi@gmail.com";
    var escapeHtml = function (value) {
      return String(value || "").replace(/[&<>"']/g, function (ch) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
      });
    };
    var fields = [
      ["Reference", data.orderId],
      ["Enquiry type", inquiryType === "job" ? "Job opportunity" : "Business enquiry"],
      ["Name", data.name],
      ["Email", data.email],
      ["Phone / WhatsApp", data.phone || "Not provided"],
      ["Company", data.company || "Not provided"],
      ["Service", data.service],
      ["Role", data.role || "Not provided"],
      ["Job type", data.jobType || "Not specified"],
      ["Portfolio / resume", data.portfolioUrl || "Not provided"],
      ["Budget", data.budget || "Not specified"],
      ["Timeline", data.timeline || "Not specified"],
      ["Preferred contact", data.contactPreference || "Email or phone"],
      ["Submitted", data.submittedAt || new Date().toISOString()]
    ];
    var subjectPrefix = inquiryType === "job" ? "New job opportunity" : "New business enquiry";
    var plain = subjectPrefix + " — " + data.orderId + "\n\n" +
      fields.map(function (field) { return field[0] + ": " + field[1]; }).join("\n") +
      "\n\nMESSAGE\n" + data.message;
    var html = "<h2>" + escapeHtml(subjectPrefix) + "</h2><h3>Reference: " + escapeHtml(data.orderId) +
      "</h3><table cellpadding='8' cellspacing='0' style='border-collapse:collapse'>" +
      fields.map(function (field) {
        return "<tr><td><b>" + escapeHtml(field[0]) + "</b></td><td>" + escapeHtml(field[1]) + "</td></tr>";
      }).join("") +
      "</table><h3>Message</h3><p style='white-space:pre-wrap'>" + escapeHtml(data.message) + "</p>";

    var orderLock = LockService.getScriptLock();
    if (!orderLock.tryLock(10000)) return output({ ok: false, error: "Enquiry is busy" });
    try {
      pruneOldReceipts(props);
      var receiptKey = "ORDER_DONE_" + data.orderId;
      if (props.getProperty(receiptKey)) return output({ ok: true, orderId: data.orderId });
      GmailApp.sendEmail(inbox, subjectPrefix + " " + data.orderId + " — " + data.service,
        plain, { htmlBody: html, replyTo: data.email, name: "JOHN ONLINE SERVICES AND APPLICATIONS" });
      props.setProperty(receiptKey, new Date().toISOString());
    } finally {
      orderLock.releaseLock();
    }

    var confirmationSubject = inquiryType === "job"
      ? "We received your job opportunity enquiry — " + data.orderId
      : "We received your project request — " + data.orderId;
    var confirmation = "Hello " + data.name + ",\n\n" +
      (inquiryType === "job" ? "We have received your job opportunity enquiry.\n" : "We have received your project request.\n") +
      "Your reference is " + data.orderId + ".\n" +
      (inquiryType === "job" ? "Role / opportunity: " + data.role : "Requested service: " + data.service) +
      "\n\nWe will review your details and contact you soon.\n\nJOHN ONLINE SERVICES AND APPLICATIONS";
    // Acknowledgement failure must not prompt the customer to resubmit a duplicate enquiry.
    try {
      GmailApp.sendEmail(data.email, confirmationSubject, confirmation,
        { name: "JOHN ONLINE SERVICES AND APPLICATIONS" });
    } catch (acknowledgementError) {
      console.error("Customer acknowledgement failed after enquiry receipt.");
    }
    return output({ ok: true, orderId: data.orderId });
  } catch (error) {
    // Avoid logging raw user data or authentication material from exceptions.
    console.error("Contact enquiry processing failed.");
    return output({ ok: false, error: "Enquiry processing failed" });
  }
}

function output(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

// Bound Script Properties growth while retaining recent replay protection.
function pruneOldReceipts(props) {
  var all = props.getProperties();
  var keys = Object.keys(all).filter(function (key) { return key.indexOf("ORDER_DONE_") === 0; });
  if (keys.length < 900) return;
  var now = Date.now();
  var maxAge = 90 * 24 * 60 * 60 * 1000;
  keys.sort(function (a, b) { return (Date.parse(all[a]) || 0) - (Date.parse(all[b]) || 0); });
  var removed = 0;
  keys.forEach(function (key) {
    var timestamp = Date.parse(all[key]);
    if (!Number.isFinite(timestamp) || now - timestamp > maxAge || keys.length - removed > 900) {
      props.deleteProperty(key);
      removed++;
    }
  });
}
