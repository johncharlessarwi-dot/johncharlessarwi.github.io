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

HTML, CSS, vanilla JavaScript, GitHub REST API, Vercel Node.js Functions, Google Apps Script, and Gmail.

## Global transformation

A staged rebuild of this portfolio is being prepared on the `feat/portfolio-global-transformation-2026-12-24` branch. The research, framework decision, design benchmarks, route-preservation requirements, and acceptance gates are documented in [docs/PORTFOLIO-GLOBAL-TRANSFORMATION.md](docs/PORTFOLIO-GLOBAL-TRANSFORMATION.md). The current production baseline remains unchanged until the new application passes its migration and quality gates and the owner explicitly approves release.

## Featured public repositories

These repositories provide publicly accessible source-code examples from my software work:

- [SafeNet — RADIUS and network access management](https://github.com/johncharlessarwi-dot/safe-net)
- [Campus Connect — university information platform](https://github.com/johncharlessarwi-dot/campusconnectapp)
- [SmartVote Platform — digital election workflows](https://github.com/johncharlessarwi-dot/smartvote-platform)
- [PHARMAFLOW — pharmacy management system](https://github.com/johncharlessarwi-dot/PHARMACEUTICAL-MANAGEMENT-SYSYTEM)
- [MWECAU DigiVote — Laravel-based voting platform](https://github.com/johncharlessarwi-dot/mwecau_digivote_laravel)

For current live products, selected case studies and project enquiries, visit the [official portfolio](https://john-charles-sarwi-portfolio.vercel.app/).

## Run locally

The Next.js App Router implementation is being developed on the `feat/portfolio-global-transformation-2026-12-24` branch. Use Node.js 20.9+:

```bash
npm install
npm run dev
```

The existing static HTML pages and Vercel API endpoints remain in the repository during the staged migration. Do not switch production framework settings until every route and API contract has been migrated and verified.

Run checks with:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Required Vercel environment variables

Configure these in Vercel Project Settings → Environment Variables. Keep all values server-side and never commit secrets.

| Variable | Purpose |
| --- | --- |
| `GOOGLE_APPS_SCRIPT_URL` | Deployed Google Apps Script Web App URL ending in `/exec`. |
| `ORDER_WEBHOOK_SECRET` | Shared secret used to authenticate Vercel-to-Apps-Script requests. |

After changing Vercel environment variables, redeploy the project. The Apps Script project must separately store the same `ORDER_WEBHOOK_SECRET` in Script properties. The optional `ORDER_INBOX` property controls the notification destination; the default is `johncharlessarwi@gmail.com`.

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
