const USER = "johncharlessarwi-dot";
const REPO = USER + "/johncharlessarwi.github.io";
const API = "https://api.github.com";
const FEATURED_REPOS = [
  "bizflow-ai",
  "fima-microfinance-management-system",
  "wpms",
  "BHOKE-AGROVERT-SYSTEM",
  "JOB-CRAFT-AGENTIC-AI",
  "safe-net",
  "campusconnectapp",
  "agentic-tourism-platform"
];

async function github(path) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  const response = await fetch(API + path, {
    headers,
    signal: AbortSignal.timeout(7000)
  });
  if (!response.ok) throw new Error("GitHub API returned " + response.status);
  return response.json();
}

async function settled(promise, fallback) {
  try { return await promise; } catch { return fallback; }
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  // Cache at the Vercel edge; browsers consume one same-origin endpoint instead
  // of spending their own unauthenticated GitHub API quota.
  res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=3600");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  const [profile, repos, events] = await Promise.all([
    settled(github("/users/" + USER), null),
    settled(github("/users/" + USER + "/repos?type=public&sort=updated&per_page=100"), []),
    settled(github("/users/" + USER + "/events/public?per_page=30"), [])
  ]);

  const availableRepos = new Set(Array.isArray(repos) ? repos.map(repo => String(repo.name || "").toLowerCase()) : []);
  const commitEntries = await Promise.all(FEATURED_REPOS.map(async name => {
    if (!availableRepos.has(name.toLowerCase())) return [name, null];
    const commits = await settled(github("/repos/" + USER + "/" + encodeURIComponent(name) + "/commits?per_page=1"), []);
    const commit = Array.isArray(commits) && commits.length ? commits[0] : null;
    return [name, commit];
  }));

  const commits = Object.fromEntries(commitEntries);
  const hasAnyData = Boolean(profile) || (Array.isArray(repos) && repos.length) || (Array.isArray(events) && events.length);
  if (!hasAnyData) {
    return res.status(200).json({
      profile: null,
      repos: [],
      events: [],
      commits: {},
      staleFallback: true,
      message: "GitHub data is temporarily unavailable."
    });
  }

  return res.status(200).json({
    profile,
    repos: Array.isArray(repos) ? repos : [],
    events: Array.isArray(events) ? events : [],
    commits,
    generatedAt: new Date().toISOString(),
    partial: !profile || !Array.isArray(repos) || !Array.isArray(events)
  });
};
