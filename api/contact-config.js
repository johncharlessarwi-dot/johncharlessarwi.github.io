module.exports = function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.setHeader("Cache-Control", "no-store");
    return res.status(405).json({ error: "Method not allowed." });
  }
  res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
  const siteKey = process.env.TURNSTILE_SITE_KEY || "";
  return res.status(200).json({ turnstileSiteKey: siteKey || null, enabled: Boolean(siteKey) });
};
