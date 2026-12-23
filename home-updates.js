(function () {
  const root = document.getElementById("home-updates-list");
  if (!root) return;

  let started = false;
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const safeUrl = (value) => {
    try {
      const url = new URL(value);
      return url.origin === "https://github.com" && url.pathname.startsWith("/johncharlessarwi-dot/")
        ? url.href
        : "https://github.com/johncharlessarwi-dot/johncharlessarwi.github.io";
    } catch {
      return "https://github.com/johncharlessarwi-dot/johncharlessarwi.github.io";
    }
  };

  async function loadUpdates() {
    if (started) return;
    started = true;
    root.setAttribute("aria-busy", "true");
    try {
      const response = await fetch("./updates.json", {
        cache: "default",
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error("Updates are temporarily unavailable.");
      const data = await response.json();
      if (!Array.isArray(data.updates)) throw new Error("The updates feed format is invalid.");

      root.replaceChildren();
      const items = data.updates.slice(0, 3);
      if (!items.length) {
        root.append(make("p", "home-updates-empty", "No public updates have been published yet."));
      } else {
        items.forEach((item) => {
          const card = make("article", "home-update-card");
          const meta = make(
            "div",
            "home-update-meta",
            new Date(item.date).toLocaleDateString() + " · " + String(item.shortSha || "").slice(0, 7)
          );
          card.append(
            meta,
            make("h3", "", item.title || "Project update"),
            make("p", "", item.summary || "A verified public repository update.")
          );
          const link = make("a", "", "Inspect commit ↗");
          link.href = safeUrl(item.url);
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          card.append(link);
          root.append(card);
        });
      }
    } catch {
      const fallback = make("p", "home-updates-empty");
      const link = make("a", "", "View GitHub activity ↗");
      link.href = "https://github.com/johncharlessarwi-dot";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      fallback.append("The latest feed is temporarily unavailable. ", link);
      root.replaceChildren(fallback);
    } finally {
      root.setAttribute("aria-busy", "false");
    }
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadUpdates();
    }, { rootMargin: "160px 0px", threshold: 0.01 });
    observer.observe(root);
  } else {
    loadUpdates();
  }
})();
