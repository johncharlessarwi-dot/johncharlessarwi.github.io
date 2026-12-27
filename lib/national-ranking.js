const METRIC_KEYS = ["score", "commits", "merged", "reviews"];

function plainText(value) {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function parseRank(cell) {
  const match = plainText(cell).match(/#\s*(\d+)/);
  return match ? Number(match[1]) : null;
}

function parseCommittedProfile(html) {
  if (typeof html !== "string" || !html.includes("johncharlessarwi-dot")) {
    throw new Error("The committed profile response was not valid.");
  }

  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
  const tanzaniaRow = rows.find((row) =>
    /href=["'][^"']*\/tanzania(?:\/|["'])/i.test(row) &&
    /\bTanzania\b/i.test(plainText(row))
  );
  if (!tanzaniaRow) throw new Error("The Tanzania placement was not present in the profile.");

  const cells = [...tanzaniaRow.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => match[1]);
  if (cells.length < 4) throw new Error("The Tanzania ranking row was incomplete.");

  const ranks = Object.fromEntries(METRIC_KEYS.map((key, index) => [key, parseRank(cells[index])]));
  if (METRIC_KEYS.some((key) => !Number.isInteger(ranks[key]) || ranks[key] < 1)) {
    throw new Error("The Tanzania ranking values could not be read.");
  }

  const timestamps = [...html.matchAll(/<time\b[^>]*datetime=["']([^"']+)["']/gi)];
  const updatedAt = timestamps.length ? timestamps[timestamps.length - 1][1] : null;
  if (!updatedAt || Number.isNaN(Date.parse(updatedAt))) {
    throw new Error("The source update date was not available.");
  }

  return {
    login: "johncharlessarwi-dot",
    country: "Tanzania",
    metric: "commits",
    rank: ranks.commits,
    ranks,
    updatedAt,
    source: "https://committed.top/dev/johncharlessarwi-dot",
    leaderboard: "https://committed.top/tanzania/commits"
  };
}

module.exports = { parseCommittedProfile };
