const USER = "johncharlessarwi-dot";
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
  const remaining = response.headers.get("x-ratelimit-remaining");
  const reset = response.headers.get("x-ratelimit-reset");
  if (!response.ok) {
    const error = new Error("GitHub API returned " + response.status);
    error.status = response.status;
    error.rateLimitRemaining = remaining;
    error.rateLimitReset = reset;
    throw error;
  }
  return {
    data: await response.json(),
    rateLimitRemaining: remaining,
    rateLimitReset: reset
  };
}

async function settled(promise, fallback) {
  try {
    const result = await promise;
    return { value: result.data, failed: false, rateLimitRemaining: result.rateLimitRemaining, rateLimitReset: result.rateLimitReset };
  } catch (error) {
    return {
      value: fallback,
      failed: true,
      status: Number.isInteger(error.status) ? error.status : null,
      rateLimitRemaining: error.rateLimitRemaining || null,
      rateLimitReset: error.rateLimitReset || null
    };
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  // One same-origin snapshot replaces visitor-side GitHub API requests.
  // Serve stale data while Vercel refreshes it; never cache a total outage.
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  const [profileResult, reposResult, eventsResult] = await Promise.all([
    settled(github("/users/" + USER), null),
    settled(github("/users/" + USER + "/repos?type=public&sort=updated&per_page=100"), []),
    settled(github("/users/" + USER + "/events/public?per_page=30"), [])
  ]);

  const profile = profileResult.value;
  const repos = Array.isArray(reposResult.value) ? reposResult.value : [];
  const events = Array.isArray(eventsResult.value) ? eventsResult.value : [];
  const availableRepos = new Set(repos.map(repo => String(repo.name || "").toLowerCase()));

  // Commit lookups are performed server-side and share the same edge-cached response.
  const commitEntries = await Promise.all(FEATURED_REPOS.map(async name => {
    if (!availableRepos.has(name.toLowerCase())) return [name, null, false];
    const result = await settled(
      github("/repos/" + USER + "/" + encodeURIComponent(name) + "/commits?per_page=1"),
      []
    );
    const commit = Array.isArray(result.value) && result.value.length ? result.value[0] : null;
    return [name, commit, result.failed];
  }));

  const commits = Object.fromEntries(commitEntries.map(([name, commit]) => [name, commit]));
  const commitFeedFailed = commitEntries.some(([, , failed]) => failed);
  const primaryFailed = profileResult.failed && reposResult.failed && eventsResult.failed;
  if (primaryFailed) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Retry-After", "60");
    return res.status(200).json({
      profile: null,
      repos: [],
      events: [],
      commits: {},
      staleFallback: true,
      partial: true,
      message: "GitHub data is temporarily unavailable. You can still browse the public GitHub profile.",
      profileUrl: "https://github.com/" + USER
    });
  }

  const rateLimit = [profileResult, reposResult, eventsResult]
    .filter(result => result.rateLimitRemaining !== null && result.rateLimitRemaining !== undefined)
    .map(result => Number(result.rateLimitRemaining))
    .filter(Number.isFinite);
  const generatedAt = new Date().toISOString();

  return res.status(200).json({
    profile,
    repos,
    events,
    commits,
    generatedAt,
    partial: profileResult.failed || reposResult.failed || eventsResult.failed || commitFeedFailed,
    feeds: {
      profile: profileResult.failed ? "unavailable" : "available",
      repositories: reposResult.failed ? "unavailable" : "available",
      activity: eventsResult.failed ? "unavailable" : "available",
      featuredCommits: commitFeedFailed ? "partial" : "available"
    },
    rateLimitRemaining: rateLimit.length ? Math.min(...rateLimit) : null,
    profileUrl: "https://github.com/" + USER
  });
};
