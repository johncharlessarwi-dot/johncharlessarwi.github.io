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
    const navLinks = [...nav.querySelectorAll("a")];
    const isOpen = () => menu.getAttribute("aria-expanded") === "true";
    const closeMenu = ({ restoreFocus = false } = {}) => {
      if (!isOpen()) return;
      setOpen(false);
      if (restoreFocus) menu.focus();
    };
    menu.addEventListener("click", () => {
      const opening = !isOpen();
      setOpen(opening);
      if (opening && window.matchMedia("(max-width: 680px)").matches) {
        requestAnimationFrame(() => navLinks[0]?.focus());
      }
    });
    navLinks.forEach(link => link.addEventListener("click", () => closeMenu()));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeMenu({ restoreFocus: true });
      if (event.key === "Tab" && isOpen() && window.matchMedia("(max-width: 680px)").matches) {
        const first = navLinks[0];
        const last = navLinks[navLinks.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          menu.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          menu.focus();
        }
      }
    });
    document.addEventListener("click", event => {
      if (!nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
    });
    window.addEventListener("resize", () => closeMenu());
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
  const christmasScript = document.createElement("script");
  christmasScript.src = "/christmas-theme/christmas-theme.js";
  christmasScript.defer = true;
  document.body.appendChild(christmasScript);
})();
