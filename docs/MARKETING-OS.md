# Public Marketing & Update Distribution

## What this system does

The portfolio now has a public build-updates page at `/updates.html`, a machine-readable JSON feed at `/updates.json`, and an RSS 2.0 subscription feed at `/updates.xml`.

The GitHub Actions workflow `.github/workflows/public-updates.yml` refreshes both feeds from the repository's public commit history after pushes to `main`, once daily, or on manual workflow dispatch. It publishes the generated feed files back to `main`; Vercel's existing Git integration then deploys the updated public site.

The updates page includes share links for LinkedIn, X, WhatsApp and the browser's native share sheet. It also links directly to the source commits so visitors can verify what changed.

## Distribution URLs

- Public profile: https://john-charles-sarwi-portfolio.vercel.app/
- Public build log: https://john-charles-sarwi-portfolio.vercel.app/updates.html
- RSS: https://john-charles-sarwi-portfolio.vercel.app/updates.xml
- JSON: https://john-charles-sarwi-portfolio.vercel.app/updates.json
- Source repository: https://github.com/johncharlessarwi-dot/johncharlessarwi.github.io

## Important boundaries

This is an automated public activity feed and share hub, not an auto-posting bot for third-party social networks. LinkedIn, X, WhatsApp and other platforms require their own authenticated API access, application approvals and/or user consent before posts can be published automatically. The current implementation does not scrape accounts, publish unsolicited messages, or claim that every website on the internet will automatically display each change.

Only public commits from this repository are included. Never put private client details, credentials, tokens, unpublished product information or personal data into public commit messages. Use clear, truthful commit titles because those titles appear in the public feed.

## Operating checks

1. Confirm the GitHub Actions workflow succeeds after a push to `main`.
2. Confirm `updates.json` and `updates.xml` refresh with the latest public commit.
3. Confirm Vercel deploys the generated files.
4. Subscribe to the RSS URL in an RSS reader and share the updates page through professional networks.
5. Connect a supported social publishing provider separately before enabling authenticated automatic posting.
