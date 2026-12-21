(function () {
  "use strict";

  window.dataLayer = window.dataLayer || [];

  var whatsappMessages = {
    "/": "Hello JOHN ONLINE SERVICES AND APPLICATIONS, I found your portfolio and would like to discuss a digital project.",
    "/index.html": "Hello JOHN ONLINE SERVICES AND APPLICATIONS, I found your portfolio and would like to discuss a digital project.",
    "/about": "Hello John, I read your developer profile and would like to discuss a technical collaboration.",
    "/projects": "Hello John, I viewed your projects and would like to discuss a similar software solution.",
    "/updates": "Hello John, I viewed your latest build updates and would like to discuss a software project.",
    "/services": "Hello JOHN ONLINE SERVICES AND APPLICATIONS, I am interested in your website and custom software services.",
    "/pricing": "Hello JOHN ONLINE SERVICES AND APPLICATIONS, I reviewed your pricing and would like a project quotation.",
    "/contact": "Hello JOHN ONLINE SERVICES AND APPLICATIONS, I would like to discuss a business project.",
    "/resume": "Hello John, I reviewed your Software Developer resume and would like to discuss an opportunity.",
    "/bizflow-ai": "Hello John, I viewed the BizFlow AI case study and would like to discuss an AI-enabled business system.",
    "/software-developer-tanzania": "Hello John, I am contacting you about a software engineering opportunity or technical collaboration.",
    "/custom-software-development-tanzania": "Hello JOHN ONLINE SERVICES AND APPLICATIONS, I need a website or custom software solution."
  };

  function safeLink(link) {
    if (!link) return undefined;
    try {
      var url = new URL(link.href, window.location.href);
      return url.protocol === "https:" || url.protocol === "http:"
        ? url.origin + url.pathname
        : undefined;
    } catch (error) {
      return undefined;
    }
  }

  function track(eventName, link) {
    var data = {
      page_path: window.location.pathname,
      link_url: safeLink(link)
    };
    window.dataLayer.push(Object.assign({ event: eventName }, data));
    if (typeof window.va === "function") {
      window.va("event", { name: eventName, data: data });
    }
  }

  var pageMessage = whatsappMessages[window.location.pathname] ||
    "Hello JOHN ONLINE SERVICES AND APPLICATIONS, I would like to discuss a project.";
  document.querySelectorAll('a[href*="wa.me/255698170989"]').forEach(function (link) {
    try {
      var url = new URL(link.href, window.location.href);
      if (!url.searchParams.has("text")) {
        url.searchParams.set("text", pageMessage);
        link.href = url.toString();
      }
    } catch (error) {
      // Leave malformed external links untouched.
    }
  });

  document.addEventListener("click", function (event) {
    var target = event.target;
    var link = target && typeof target.closest === "function"
      ? target.closest("a[href]")
      : null;
    if (!link) return;

    var href = link.getAttribute("href") || "";
    var destination;
    try {
      destination = new URL(href, window.location.href);
    } catch (error) {
      return;
    }

    if (
      (destination.protocol === "https:" || destination.protocol === "http:") &&
      (destination.hostname === "wa.me" || destination.hostname === "www.wa.me" || destination.hostname === "api.whatsapp.com")
    ) {
      track(link.dataset.ctaType === "business" ? "jos_business_enquiry_click" : "jos_whatsapp_click", link);
    } else if (href.toLowerCase().startsWith("mailto:")) {
      track(link.dataset.ctaType === "job" ? "jos_job_opportunity_click" : "jos_email_click", link);
    } else if (href.toLowerCase().startsWith("tel:")) {
      track("jos_phone_click", link);
    }
  });

  document.addEventListener("submit", function (event) {
    if (event.target && event.target.id === "project-form") {
      track("jos_project_form_start", null);
    } else if (event.target && event.target.id === "job-form") {
      track("jos_job_form_start", null);
    }
  }, true);

  document.addEventListener("jos:project-form-success", function () {
    track("jos_project_form_success", null);
  });
  document.addEventListener("jos:job-form-success", function () {
    track("jos_job_form_success", null);
  });

  if (window.location.pathname === "/thank-you") {
    track("jos_thank_you_view", null);
  }
})();
