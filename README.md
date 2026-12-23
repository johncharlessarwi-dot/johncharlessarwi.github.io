<p align="center">
  <a href="https://github.com/johncharlessarwi-dot"><img src="https://avatars.githubusercontent.com/u/263143496?v=4" width="120" height="120" alt="John Charles Sarwi" /></a>
  <br />
  <a href="https://wa.me/255698170989">Chat na John kwenye WhatsApp · +255 698 170 989</a>
</p>

<div align="center">
  <img src="assets/readme/project-motion.svg" width="100%" alt="JOHN DEVELOPER PORTFOLIO animated overview banner" />
</div>

# John Charles Sarwi — Developer Portfolio

[![Proprietary License](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)

A responsive developer portfolio with GitHub project discovery, public activity, a GitHub Actions delivery activity feed, and a project enquiry form.

**Website:** https://john-charles-sarwi-portfolio.vercel.app/  
**GitHub:** https://github.com/johncharlessarwi-dot

## Features

- Responsive dark interface with mobile navigation.
- Public GitHub profile statistics, repository discovery, and recent activity.
- Featured projects, searchable project cards, and category filters.
- Project changelog linking to public commits.
- Public GitHub Actions delivery activity, including workflow status and commit links.
- Project enquiry form with server-side validation, a honeypot, and unique order references.
- Google Apps Script + Gmail order notifications and customer acknowledgement.
- SEO metadata and reduced-motion support.

## Professional focus

The portfolio serves two audiences:

- **International software career:** engineering roles, internships, remote opportunities, and technical collaborations.
- **JOHN ONLINE SERVICES AND APPLICATIONS:** websites, custom business systems, POS/ERP solutions, and AI-enabled workflow automation.

## Stack

HTML, CSS, vanilla JavaScript, Node.js serverless functions, GitHub REST API, Vercel, optional Supabase/PostgreSQL contact storage, Cloudflare Turnstile, Google Apps Script, and Gmail.

## Featured public repositories

These repositories provide publicly accessible source-code examples from my software work:

- [SafeNet — RADIUS and network access management](https://github.com/johncharlessarwi-dot/safe-net)
- [Campus Connect — university information platform](https://github.com/johncharlessarwi-dot/campusconnectapp)
- [SmartVote Platform — digital election workflows](https://github.com/johncharlessarwi-dot/smartvote-platform)
- [PHARMAFLOW — pharmacy management system](https://github.com/johncharlessarwi-dot/PHARMACEUTICAL-MANAGEMENT-SYSYTEM)
- [WPMS — pharmacy ERP](https://github.com/johncharlessarwi-dot/wpms) — Next.js, Prisma, PostgreSQL and FEFO workflows.
- [MWECAU DigiVote — Laravel-based voting platform](https://github.com/johncharlessarwi-dot/mwecau_digivote_laravel)

For current live products, selected case studies and project enquiries, visit the [official portfolio](https://john-charles-sarwi-portfolio.vercel.app/).

## Run locally

The site is static HTML/CSS/JavaScript with Vercel serverless endpoints. To preview the pages and their local API fixtures:

```bash
node scripts/lighthouse-server.js
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The preview server provides safe fixtures for GitHub, deployment and site-metadata endpoints; it does not connect to production services or send real enquiries.

Run the unit and integration tests with Node.js 22 or newer:

```bash
node --test tests/*.test.js
```

Run the browser smoke tests with the pinned Playwright runner:

```bash
npm init -y
npm install --no-save --no-package-lock @playwright/test@1.66.1
npx playwright install chromium
npx playwright test
```

## Contact submission architecture

The business project form on the homepage and the separate job-opportunity form on the Contact page both submit to `POST /api/contact`. The server validates fields, normalizes Tanzanian mobile numbers, checks the honeypot, applies rate limiting and verifies Cloudflare Turnstile when configured.

A dedicated Supabase project can persist enquiries through the server-only `submit_contact_submission` RPC. Its SQL setup is in [database/contact-submissions.sql](database/contact-submissions.sql); setup instructions are in [docs/contact-storage-setup.md](docs/contact-storage-setup.md). Supabase is optional until the dedicated project and environment variables are configured. Without it, the existing Google Apps Script email path remains as a compatibility fallback with best-effort in-memory rate limiting. Never expose service-role, Turnstile or webhook secrets in frontend files.

## Vercel environment variables

Configure only the values needed for the services you activate in Vercel Project Settings → Environment Variables. Keep all secrets server-side and never commit them.

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Dedicated portfolio contact database URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for the contact-storage RPC. |
| `RATE_LIMIT_HASH_SECRET` | Random secret used to HMAC IP identifiers for rate limiting. |
| `TURNSTILE_SITE_KEY` | Public site key returned by `/api/contact-config` when both Turnstile keys are configured. |
| `TURNSTILE_SECRET_KEY` | Server-only Cloudflare Turnstile verification secret. |
| `GOOGLE_APPS_SCRIPT_URL` | Deployed Google Apps Script Web App URL ending in `/exec`. |
| `ORDER_WEBHOOK_SECRET` | Shared server-side secret used by the Apps Script notification path. |
| `GITHUB_TOKEN` | Optional server-only token for higher GitHub API limits. |

The Apps Script project must separately store the same `ORDER_WEBHOOK_SECRET` in Script properties. The optional `ORDER_INBOX` property controls its notification destination; the default is `johncharlessarwi@gmail.com`.

## GitHub data

The browser requests one same-origin `/api/github` snapshot rather than fanning out to GitHub's public API. The server fetches profile, repositories, activity and featured-repository commit data, caches the response for 30 minutes, and serves stale cached data while refreshing. Partial and total upstream failures return safe fallbacks so visitors are not left with permanent loading states. Private repositories and private activity are never exposed.

## Quality gates

- `node --test tests/*.test.js` — API, security, metadata, sitemap and internal-link checks.
- ESLint 10.17.0 — undefined-variable and unreachable-code checks for browser, API, script and test JavaScript.
- Prettier 3.10.3 — formatting checks for workflow/configuration files, documentation and the Playwright suite.
- Playwright/Chromium — public page rendering, mobile navigation, business enquiries and job-opportunity submissions.
- Lighthouse — mobile throttled-4G checks for Performance, Accessibility, Best Practices and SEO.
- axe-core — WCAG 2.2 AA automated accessibility checks.
- Gitleaks — full Git history secret scanning on pull requests and scheduled runs.
- Dependabot — weekly GitHub Actions dependency updates.

Vercel uses `cleanUrls`, cache headers and the Content Security Policy in `vercel.json`. Pull requests receive preview deployments; production deployment is controlled separately.

## Delivery activity feed

The server-side `/api/deployments` endpoint reads public GitHub Actions workflow-run metadata. No API token is required. The panel reports CI/CD workflow activity and links to each run; it is not a complete Vercel production deployment history.

## Add featured projects

Edit the `featured` array in `app.js`. Other public repositories are discovered automatically.

© John Charles Sarwi

---

<!-- Developer contact links -->
<div align="center">
  <h3>Connect with the developer</h3>
  <a href="https://wa.me/255698170989?text=Habari%20John%2C%20nimeona%20project%20yako%20GitHub.">
    <img src="https://img.shields.io/badge/WhatsApp-Chat%20with%20John-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp John Charles Sarwi" />
  </a>
  <a href="https://john-charles-sarwi-portfolio.vercel.app/">
    <img src="https://img.shields.io/badge/Portfolio-View%20Developer%20Profile-146C94?style=for-the-badge&logo=vercel&logoColor=white" alt="John Charles Sarwi developer portfolio" />
  </a>
  <p><strong>Developer:</strong> <a href="https://john-charles-sarwi-portfolio.vercel.app/">John Charles Sarwi</a> · Tanzania</p>
</div>
<!-- End developer contact links -->
