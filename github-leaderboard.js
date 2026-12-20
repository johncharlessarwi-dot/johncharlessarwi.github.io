(() => {
  "use strict";

  const rankValue = document.getElementById("github-rank");
  const rankLabel = document.getElementById("github-rank-label");
  const leadersList = document.getElementById("github-leader-list");
  const leadersStatus = document.getElementById("github-leaders-status");
  if (!rankValue || !rankLabel || !leadersList || !leadersStatus) return;

  const ownerLogin = "johncharlessarwi-dot";
  const endpoint = "https://api.github.com/repos/johncharlessarwi-dot/johncharlessarwi.github.io/contributors?per_page=100";

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function isContributor(value) {
    return value && typeof value.login === "string" &&
      /^[a-zA-Z0-9-]{1,39}$/.test(value.login) &&
      Number.isSafeInteger(value.contributions) && value.contributions >= 0;
  }

  function render(contributors) {
    const ordered = contributors.filter(isContributor).sort((a, b) =>
      b.contributions - a.contributions || a.login.localeCompare(b.login)
    );
    const ownIndex = ordered.findIndex(person => person.login.toLowerCase() === ownerLogin);

    rankValue.textContent = ownIndex >= 0 ? "#" + (ownIndex + 1) : "—";
    rankLabel.textContent = ownIndex >= 0
      ? ordered[ownIndex].contributions.toLocaleString() + " contributions in this repository"
      : "No contributor record returned for this profile.";

    leadersList.replaceChildren();
    ordered.slice(0, 7).forEach((person, index) => {
      const item = element("li", "github-leader-item");
      if (person.login.toLowerCase() === ownerLogin) item.classList.add("is-owner");
      const position = element("span", "github-leader-position", "#" + (index + 1));
      const link = element("a", "github-leader-name", person.login);
      link.href = "https://github.com/" + encodeURIComponent(person.login);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const count = element("span", "github-leader-count", person.contributions.toLocaleString());
      item.append(position, link, count);
      leadersList.append(item);
    });

    if (!ordered.length) {
      leadersList.append(element("li", "github-leader-loading", "No public contributor data is available."));
    }
    leadersStatus.textContent = ordered.length ? "UPDATED LIVE" : "NO DATA";
  }

  async function load() {
    leadersStatus.textContent = "LOADING";
    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error("Contributor data is temporarily unavailable.");
      const contributors = await response.json();
      if (!Array.isArray(contributors)) throw new Error("Unexpected GitHub response.");
      render(contributors);
    } catch {
      rankValue.textContent = "—";
      rankLabel.textContent = "Contributor ranking is temporarily unavailable.";
      leadersList.replaceChildren(element("li", "github-leader-loading", "Open the public GitHub contributor graph to verify repository activity."));
      leadersStatus.textContent = "TEMPORARILY OFFLINE";
    }
  }

  load();
})();
