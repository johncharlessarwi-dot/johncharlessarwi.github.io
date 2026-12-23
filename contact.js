(() => {
  "use strict";
  const form = document.getElementById("job-form");
  if (!form) return;

  const status = document.getElementById("job-form-status");
  const button = document.getElementById("job-submit");
  const phone = form.elements.namedItem("phone");
  const turnstileContainer = document.getElementById("job-turnstile-container");
  const turnstileToken = document.getElementById("job-turnstile-token");
  let turnstileWidgetId = null;

  const setError = (field, message) => {
    if (!field || !field.name) return;
    const node = form.querySelector('[data-error-for="' + field.name + '"]');
    if (node) {
      node.textContent = message || "";
      node.hidden = !message;
    }
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  };

  const validatePhone = () => {
    if (!phone) return true;
    const value = phone.value.trim().replace(/[\s().-]/g, "");
    const valid = !value || /^(?:\+255|0)[67]\d{8}$/.test(value);
    const message = valid ? "" : "Enter a Tanzanian mobile number in +255, 06x or 07x format.";
    phone.setCustomValidity(message);
    setError(phone, message);
    return valid;
  };

  async function initTurnstile() {
    try {
      const response = await fetch("/api/contact-config", {
        headers: { Accept: "application/json" },
        credentials: "same-origin"
      });
      if (!response.ok) return;
      const config = await response.json();
      if (!config.turnstileSiteKey) return;
      turnstileContainer.hidden = false;
      if (!window.turnstile) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.async = true;
          script.defer = true;
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }
      if (!window.turnstile) return;
      turnstileWidgetId = window.turnstile.render("#job-turnstile-widget", {
        sitekey: config.turnstileSiteKey,
        callback: token => { turnstileToken.value = token; },
        "expired-callback": () => { turnstileToken.value = ""; },
        "error-callback": () => { turnstileToken.value = ""; }
      });
    } catch {
      turnstileContainer.hidden = false;
      status.textContent = "Spam protection could not load. Refresh the page before sending.";
    }
  }

  form.elements.namedItem("formStartedAt").value = String(Date.now());
  form.addEventListener("invalid", event => {
    if (event.target?.name) setError(event.target, event.target.validationMessage);
  }, true);
  form.addEventListener("input", event => {
    if (event.target?.name === "phone") validatePhone();
    else if (event.target?.validity?.valid) setError(event.target, "");
  });
  form.addEventListener("change", event => {
    if (event.target?.name === "phone") validatePhone();
    else if (event.target?.validity?.valid) setError(event.target, "");
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    validatePhone();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.website) {
      status.textContent = "Unable to submit this request.";
      return;
    }
    if (!turnstileContainer.hidden && !data.turnstileToken) {
      status.textContent = "Please complete the spam protection check.";
      return;
    }

    button.disabled = true;
    button.textContent = "Sending opportunity…";
    status.textContent = "Sending your professional opportunity…";
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.field === "phone") {
          setError(phone, result.error);
          phone.focus();
          return;
        }
        status.textContent = result.error || "Unable to send your opportunity right now.";
        if (turnstileWidgetId !== null && window.turnstile) {
          window.turnstile.reset(turnstileWidgetId);
          turnstileToken.value = "";
        }
        return;
      }
      status.textContent = "Your opportunity was received. Preparing your confirmation…";
      status.classList.add("is-success");
      document.dispatchEvent(new CustomEvent("jos:job-form-success"));
      window.setTimeout(() => {
        window.location.assign("/thank-you?ref=" + encodeURIComponent(result.orderId || ""));
      }, 450);
    } catch {
      status.textContent = "We could not send your opportunity. Please try again or use the career email link above.";
    } finally {
      button.disabled = false;
      button.textContent = "Send opportunity ↗";
    }
  });

  validatePhone();
  initTurnstile();
})();
