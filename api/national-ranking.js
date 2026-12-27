const { parseCommittedProfile } = require("../lib/national-ranking");

const PROFILE_URL = "https://committed.top/dev/johncharlessarwi-dot";

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=1800, stale-while-revalidate=21600");

  try {
    const response = await fetch(PROFILE_URL, {
      headers: { Accept: "text/html", "User-Agent": "JohnCharlesSarwiPortfolio/1.0 (+https://john-charles-sarwi-portfolio.vercel.app)" },
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
      throw new Error("The ranking source returned HTTP " + response.status + ".");
    }

    const profile = parseCommittedProfile(await response.text());
    return res.status(200).json({
      ...profile,
      fetchedAt: new Date().toISOString(),
      freshness: "source-snapshot"
    });
  } catch (error) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Retry-After", "300");
    return res.status(503).json({
      error: "The Tanzania ranking could not be refreshed.",
      detail: error instanceof Error ? error.message : "Unknown source error.",
      source: PROFILE_URL,
      staleDataServed: false
    });
  }
};
