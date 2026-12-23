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

A responsive multi-page developer portfolio with project case studies, server-cached GitHub activity, a GitHub Actions delivery activity feed, and a project enquiry form.

**Website:** https://john-charles-sarwi-portfolio.vercel.app/  
**GitHub:** https://github.com/johncharlessarwi-dot

## Features

- Responsive dark interface with mobile navigation.
- Public GitHub profile statistics, repository discovery, and recent activity.
- Featured projects, searchable project cards, and category filters.
- Project changelog linking to public commits.
- Public GitHub Actions delivery activity, including workflow status and commit links.
- Project enquiry form with server-side validation, a honeypot, HMAC-based rate limiting and optional private Supabase persistence.
- Google Apps Script + Gmail order notifications and customer acknowledgement.
- Dedicated WPMS Pharmacy ERP and BizFlow AI case studies with structured metadata.
- SEO metadata and reduced-motion support.

## Professional focus

The portfolio serves two audiences:

- **International software career:** engineering roles, internships, remote opportunities, and technical collaborations.
- **JOHN ONLINE SERVICES AND APPLICATIONS:** websites, custom business systems, POS/ERP solutions, and AI-enabled workflow automation.

## Stack

HTML, CSS, vanilla JavaScript, GitHub REST API, Vercel Node.js Functions, Google Apps Script, and Gmail.

## Featured public repositories

These repositories provide publicly accessible source-code examples from my software work:

- [SafeNet — RADIUS and network access management](https://github.com/johncharlessarwi-dot/safe-net)
- [Campus Connect — university information platform](https://github.com/johncharlessarwi-dot/campusconnectapp)
- [SmartVote Platform — digital election workflows](https://github.com/johncharlessarwi-dot/smartvote-platform)
- [PHARMAFLOW — pharmacy management system](https://github.com/johncharlessarwi-dot/PHARMACEUTICAL-MANAGEMENT-SYSYTEM)
- [MWECAU DigiVote — Laravel-based voting platform](https://github.com/johncharlessarwi-dot/mwecau_digivote_laravel)

For current live products, selected case studies and project enquiries, visit the [official portfolio](https://john-charles-sarwi-portfolio.vercel.app/).

## Repository structure

- `index.html`, `about.html`, `projects.html`, `updates.html`, `services.html`, `pricing.html`, `resume.html`, and `contact.html`: public pages.
- `bizflow-ai.html` and `pharmaflow-wpms.html`: project case studies.
- `styles.css`, `navigation.js`, `app.js`, `analytics.js`, and `home-updates.js`: shared presentation and browser behaviour.
- `api/`: Vercel serverless endpoints for contact delivery, GitHub snapshots and delivery activity.
- `google-apps-script/`: email notification and acknowledgement handler.
- `supabase/migrations/`: optional private contact-enquiry storage schema.
- `tests/` and `playwright/`: Node regression and browser smoke tests.
- `scripts/`: local preview server and Lighthouse/axe report helpers.

## Run locally

Install the pinned development tools with Node.js 22 or newer:

```bash
npm install
npm test
npm run lint
npm run format:check
npx playwright install chromium
npm run test:e2e
```

To preview the static pages and clean routes locally, run:

```bash
node scripts/lighthouse-server.js
```

Then open `http://127.0.0.1:4173/`. Vercel serverless endpoints under `/api` still require the configured Vercel environment variables.

## Quality and delivery checks

GitHub Actions runs the Node regression suite, ESLint, Prettier, internal-link checks, Playwright smoke tests, Gitleaks secret scanning, and a separate mobile 4G Lighthouse + axe WCAG 2.2 AA workflow. Pull requests receive Vercel Preview Deployments through the repository's Vercel integration; production deployment is tied to the protected `main` branch.

## Architecture decisions

- Keep the public site as static HTML/CSS/vanilla JavaScript to minimize runtime dependencies and preserve fast initial HTML rendering.
- Fetch GitHub data through serverless endpoints with shared caching and stale/partial-data fallbacks; never expose a GitHub token in browser code.
- Keep contact delivery server-side. Google Apps Script sends the notification and acknowledgement emails.
- When a dedicated Supabase project is configured, the contact API can persist enquiry records and apply a shared database-backed rate limit. The migration and rollout steps are in `docs/CONTACT-DATABASE-SETUP.md`.
- Keep the Supabase service-role key server-side only; do not use it in browser bundles or public variables.

## Required Vercel environment variables

Configure these in Vercel Project Settings → Environment Variables. Keep all values server-side and never commit secrets.

| Variable | Purpose |
| --- | --- |
| `GOOGLE_APPS_SCRIPT_URL` | Deployed Google Apps Script Web App URL ending in `/exec`. |
| `ORDER_WEBHOOK_SECRET` | Shared secret used to authenticate Vercel-to-Apps-Script requests and HMAC-hash rate-limit fingerprints. |
| `SUPABASE_URL` | Optional dedicated portfolio database URL; required when database persistence is enabled. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional server-only service-role secret for private enquiry persistence; never expose to the browser. |
| `PORTFOLIO_ENQUIRY_DATABASE_REQUIRED` | Set to `true` only after applying the migration and configuring both Supabase variables; otherwise the legacy email-only flow remains available. |

After changing Vercel environment variables, redeploy the project. The Apps Script project must separately store the same `ORDER_WEBHOOK_SECRET` in Script properties. The optional `ORDER_INBOX` property controls the notification destination; the default is `johncharlessarwi@gmail.com`.

## Contact enquiry database rollout

The optional Supabase migration creates private enquiry and rate-limit tables with RLS enabled and no anonymous/authenticated access policies. The current production flow remains email-only until a dedicated portfolio database is selected, the migration is applied, and the server-side environment variables above are configured. See [Contact database setup](docs/CONTACT-DATABASE-SETUP.md).

## Order email delivery

The browser submits order details to `/api/contact`. The server validates the request, generates a `JOS-YYYYMMDD-XXXXX` reference, and forwards the payload to Google Apps Script. Apps Script validates the shared secret, sends a detailed notification to the business inbox, and sends an acknowledgement to the customer.

The form must not show a successful order state unless the Apps Script response contains `ok: true`. The endpoint uses a server-side secret; it must never be exposed in frontend assets.

### Setup and troubleshooting

- [Order email deployment setup](docs/ORDER_EMAIL_SETUP.md)
- [Order email troubleshooting and error recovery](docs/ORDER_EMAIL_TROUBLESHOOTING.md)
- [Delivery activity feed documentation](docs/DELIVERY_ACTIVITY_FEED.md)
- [API tests](tests/contact-api.test.js)

A successful API response means the server-side handler accepted the mail script's success response. Confirm actual receipt in the relevant Inbox/Spam folders before declaring end-to-end email delivery verified.

## GitHub data

The portfolio uses public GitHub endpoints for profile statistics, public repositories, and public events. Unauthenticated API rate limits apply. Private repositories and private activity are not exposed.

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
