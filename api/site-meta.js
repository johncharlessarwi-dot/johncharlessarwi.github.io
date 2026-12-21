const REPOSITORY = "johncharlessarwi-dot/johncharlessarwi.github.io";
const API = "https://api.github.com";

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  try {
    const headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;

    const response = await fetch(API + "/repos/" + REPOSITORY + "/commits?per_page=1", {
      headers,
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) throw new Error("GitHub commit metadata unavailable");

    const commits = await response.json();
    const latest = Array.isArray(commits) ? commits[0] : null;
    const lastUpdated = latest?.commit?.committer?.date || latest?.commit?.author?.date || null;
    if (!lastUpdated || !Number.isFinite(Date.parse(lastUpdated))) {
      throw new Error("Latest commit timestamp is invalid");
    }

    return res.status(200).json({
      lastUpdated,
      source: "github-latest-commit",
      commitUrl: typeof latest.html_url === "string" ? latest.html_url : null
    });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      lastUpdated: null,
      source: "unavailable"
    });
  }
};
