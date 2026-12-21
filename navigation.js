(() => {
  const updateFooterDate = async () => {
    const nodes = document.querySelectorAll("[data-last-updated]");
    if (!nodes.length) return;
    try {
      const response = await fetch("/api/site-meta", {
        headers: { Accept: "application/json" },
        credentials: "same-origin"
      });
      if (!response.ok) return;
      const metadata = await response.json();
      const timestamp = Date.parse(metadata.lastUpdated || "");
      if (!Number.isFinite(timestamp)) return;
      const date = new Date(timestamp);
      const formatted = new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC"
      }).format(date);
      nodes.forEach(node => {
        node.textContent = "Last updated: " + formatted;
        node.setAttribute("datetime", date.toISOString());
      });
    } catch {
      // Keep the server-rendered fallback date when commit metadata is unavailable.
    }
  };
  updateFooterDate();

  const menu = document.getElementById("menu");
  const nav = document.getElementById("nav");

  if (menu && nav) {
    const setOpen = open => {
      nav.classList.toggle("open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      menu.textContent = open ? "×" : "☰";
    };
    menu.addEventListener("click", () => setOpen(menu.getAttribute("aria-expanded") !== "true"));
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", event => { if (event.key === "Escape") setOpen(false); });
    document.addEventListener("click", event => {
      if (!nav.contains(event.target) && !menu.contains(event.target)) setOpen(false);
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 680) setOpen(false); });
  }

  // Let visitors pause the moving technology marquee; reduced-motion preferences always win.
  const marquee = document.getElementById("tech-marquee");
  const marqueeToggle = document.getElementById("marquee-toggle");
  if (marquee && marqueeToggle) {
    let userPaused = false;
    const setMarqueePaused = paused => {
      userPaused = paused;
      marquee.classList.toggle("is-paused", paused);
      marqueeToggle.setAttribute("aria-pressed", String(paused));
      marqueeToggle.textContent = paused ? "Resume marquee" : "Pause marquee";
    };
    marqueeToggle.addEventListener("click", () => setMarqueePaused(!userPaused));
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      setMarqueePaused(true);
      marqueeToggle.hidden = true;
    }
  }

  // Pause offscreen keyframe animations and let the browser skip rendering
  // distant sections until they approach the viewport.
  const motionBlocks = [...document.querySelectorAll("main#main-content > section, .kinetic-showcase")];

  // Progressive enhancement: reveal content as it enters the viewport.
  // Content remains visible when JavaScript, IntersectionObserver or motion support is unavailable.
  // Keep the homepage hero visible for the first paint and LCP. Revealing every
  // nested card on this long page creates unnecessary style/layout work on mobile.
  const isHomePage = Boolean(document.querySelector("main#main-content > section#home"));
  const revealSelector = isHomePage
    ? "main#main-content > section:not(#home)"
    : [
        ".hero", ".page-hero", ".section", ".band", ".page-panel", ".path-card",
        ".card", ".featured-case", ".resume-preview", ".faq-item", ".page-cta",
        ".pricing-intro", ".pricing-table-wrap", ".profile-tile", ".product-tile"
      ].join(",");
  const revealItems = [...document.querySelectorAll(revealSelector)];
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(item => item.classList.add("motion-reveal", "is-visible"));
    motionBlocks.forEach(item => item.classList.add("is-in-view"));
    return;
  }

  const visibilityObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      entry.target.classList.toggle("is-in-view", entry.isIntersecting);
    });
  }, { rootMargin: "140px 0px", threshold: 0 });
  motionBlocks.forEach(item => visibilityObserver.observe(item));

  revealItems.forEach((item, index) => {
    item.classList.add("motion-reveal");
    if (item.matches(".profile-tile,.product-tile,.path-card,.page-panel,.card,.faq-item")) {
      item.style.setProperty("--reveal-delay", `${(index % 4) * 65}ms`);
    }
  });

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -36px 0px", threshold: 0.08 });

  revealItems.forEach(item => observer.observe(item));
})();
