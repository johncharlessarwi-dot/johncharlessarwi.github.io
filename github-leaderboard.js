(() => {
  "use strict";
  const endpoint = "https://api.github.com/repos/johncharlessarwi-dot/johncharlessarwi.github.io/contributors?per_page=100";
  const list = document.getElementById("github-leader-list");
  const rank = document.getElementById("github-rank");
  const label = document.getElementById("github-rank-label");
  const status = document.getElementById("github-leaders-status");
  if (!list || !rank || !label || !status) return;
  const username = "johncharlessarwi-dot";
  const safe = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  fetch(endpoint, {headers:{"Accept":"application/vnd.github+json"}, cache:"no-store"})
    .then((response) => { if (!response.ok) throw new Error("GitHub contributor data is temporarily unavailable."); return response.json(); })
    .then((contributors) => {
      if (!Array.isArray(contributors) || contributors.length === 0) throw new Error("No public contributor statistics are available yet.");
      const ordered = contributors.slice().sort((a,b) => (b.contributions||0)-(a.contributions||0));
      const ownIndex = ordered.findIndex((person) => person.login?.toLowerCase() === username);
      rank.textContent = ownIndex >= 0 ? "#" + (ownIndex + 1) : "—";
      label.textContent = ownIndex >= 0
        ? (ordered[ownIndex].contributions || 0).toLocaleString() + " recorded contributions in this repository"
        : "Your account is not listed in the current public contributor response.";
      list.innerHTML = ordered.slice(0,7).map((person,index) => {
        const self = person.login?.toLowerCase() === username;
        return '<li class="' + (self ? "github-leader-self" : "") + '"><span class="github-leader-list-rank">#' + (index+1) + '</span><img class="github-leader-avatar" src="' + safe(person.avatar_url) + '" alt="" loading="lazy" width="28" height="28"><a class="github-leader-name" href="' + safe(person.html_url) + '" target="_blank" rel="noopener noreferrer">' + safe(person.login) + (self ? " · YOU" : "") + '</a><span class="github-leader-count">' + (person.contributions||0).toLocaleString() + ' commits</span></li>';
      }).join("");
      status.textContent = "UPDATED LIVE";
    })
    .catch((error) => {
      rank.textContent = "—";
      label.textContent = error.message;
      status.textContent = "UNAVAILABLE";
      list.innerHTML = '<li class="github-leader-loading">Open the repository insights page to inspect contributor statistics.</li>';
    });
})();
