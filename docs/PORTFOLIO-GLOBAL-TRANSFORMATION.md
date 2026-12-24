# Global Portfolio Transformation — Research & Architecture Decision

**Date:** 2026-12-24  
**Repository:** `johncharlessarwi-dot/johncharlessarwi.github.io`  
**Production baseline:** multi-page HTML/CSS/vanilla JavaScript with Vercel Node.js Functions  
**Decision status:** approved for implementation on the feature branch only; no merge or deployment is authorized.

## 1. Executive decision

Rebuild the portfolio experience on **Next.js 16 (App Router) + React + TypeScript**, retaining the existing Vercel hosting and preserving the working contact, analytics, project discovery, public activity, SEO, and legal routes.

This is a deliberate marketability choice rather than a framework-fashion choice:

- The 2026 Stack Overflow Developer Survey reports Next.js used by 20.6% of respondents (2,117 of 10,281), compared with Astro at 6.2% (634 of 10,281). React is 41.5% and Node.js 46.4%.
- Next.js 16 is listed as Active LTS in the official support policy. The official npm package page reports Next.js 16.5.3 as the current package version at the time of this research.
- Astro 7.5.3 is a strong alternative for content-heavy static sites and should be preferred when minimal client JavaScript is the overriding goal. This portfolio also needs interactive GitHub data, project discovery, a contact workflow, and a demonstrable full-stack engineering stack. Next.js provides a more directly marketable React/full-stack story for the owner's stated software-engineering career direction.

Sources:
- Stack Overflow Developer Survey 2026 — web frameworks: https://survey.stackoverflow.co/2026/technology/data
- Next.js support policy: https://nextjs.org/support-policy
- Next.js 16.5 release information: https://nextjs.org/blog
- Next.js npm package: https://www.npmjs.com/package/next
- Astro 7 release: https://astro.build/blog/astro-7/
- Astro current upgrade documentation: https://docs.astro.build/en/upgrade-astro/

## 2. Global design benchmark

The goal is not to copy a template or imitate a single portfolio. The visual system will synthesize proven patterns from award-recognized and widely referenced creative-development work:

- **Valentin Gassend — Creative Developer Portfolio (CSS Nectar, 2026):** kinetic typography, WebGL/3D used as a purposeful craft demonstration, case studies, and a dedicated experiments/lab area. Reference: https://cssnectar.com/css-gallery/winners/
- **Serbyte — CSS Nectar winner (December 2026):** oversized typography, a distinctive accent color, scroll-led project storytelling, custom SVG motion, and responsive Next.js/React/TypeScript implementation. Reference: https://cssnectar.com/css-gallery/nominees/winners/
- **PASH® — CSS Design Awards (March 2026):** precise UX, restrained motion, strong typography, and a coherent visual grid. Reference: https://www.cssdesignawards.com/sites/personal-portfolio-pash/49025/
- **Bruno Simon and Braydon Coyer portfolio patterns:** interactive work should demonstrate capability, while a portfolio can combine selected projects, tools, writing, and community proof rather than acting as a static résumé. Reference: https://www.hostinger.com/uk/tutorials/web-developer-portfolio/

### Design principles to implement

1. A distinctive editorial hero with oversized kinetic type and a clear engineering proposition.
2. A signature visual motif and restrained but vivid cyan/violet/pink/lime/orange accents on the established dark identity.
3. Project cards that behave like product case studies: problem, role, stack, evidence, status, and verified live/source links.
4. Motion that communicates hierarchy and feedback, never motion for motion's sake.
5. Real project screenshots/product imagery and authentic profile photography only; never invent screenshots, credentials, metrics, or a portrait.
6. Mobile-first responsive composition, keyboard-first interaction, WCAG 2.2 AA contrast and focus, and reduced-motion support.
7. Clear conversion paths for both international software-career opportunities and JOHN ONLINE SERVICES AND APPLICATIONS enquiries.

## 3. Current repository audit

The default branch is `main`. The repository currently uses:

- Multi-page HTML documents and a shared `styles.css`.
- Vanilla JavaScript modules for navigation, GitHub data, analytics, and content rendering.
- Vercel Node.js Functions under `api/`, including contact, GitHub, deployment activity, and site metadata endpoints.
- Google Apps Script as the existing email-notification compatibility path.
- Search metadata, canonical URLs, sitemap, robots rules, structured data, RSS/Atom-style updates, and legal pages.
- A Node built-in test suite under `tests/` (32 test files at audit time).
- GitHub Actions for API tests, security checks, Lighthouse, image optimization, update feeds, and related quality checks.

Recent main-branch Pages build and public-update workflow runs on 2026-12-24 completed successfully. This is a baseline observation, not proof that every browser, accessibility, or production integration path is healthy.

The repository has no root `package.json` on `main`; it is not currently a Next.js project. A framework migration therefore needs an explicit route/API compatibility plan and a measured cutover, not a blind dependency installation.

### Existing work that must not be overwritten

- PR #22's kinetic colour showcase and Tanzania-wide GitHub ranking were merged. Treat those as existing features, not new work.
- Open PRs #36, #44, #45, #46, and #47 were visible during this audit. Inspect and preserve their work; do not recreate their changes or close them as part of this transformation.
- The latest main commit at audit time was `ee63eace3d6be4fd16500d39cee32eba7cbcccdc` (`chore(marketing): refresh public activity feeds`).

## 4. Target architecture

| Layer | Target |
|---|---|
| Framework | Next.js 16.x App Router (latest supported stable patch at implementation time) |
| UI | React + TypeScript, Server Components by default |
| Styling | Tailwind CSS 4 with semantic design tokens and CSS variables |
| Components | Accessible Radix primitives and a small, owned component system |
| Motion | Motion for React; CSS transitions for simple effects |
| Icons | Lucide React, used consistently |
| Content | Typed project and experience data, with page metadata defined per route |
| APIs | Preserve and migrate existing Vercel API behavior to Next.js Route Handlers only after contract tests pass |
| Analytics | Keep privacy-conscious event scope; never send form contents to analytics |
| Contact | Preserve server-side validation, rate limits, honeypot, Apps Script notification path, and optional database integration |
| Tests | Existing Node regression suite, Vitest for isolated UI logic, Playwright for critical journeys, Lighthouse and axe checks |
| Hosting | Existing Vercel project; no hosting migration is part of this change |

Do not add a database, authentication, or AI chat widget merely to make the portfolio appear more complex. Add capabilities only when they solve a real visitor need and can be operated securely.

## 5. Route and feature preservation map

The migration must preserve the current public routes and their intent:

- `/` — home and primary conversion paths.
- `/about` — biography and professional direction.
- `/projects` — searchable/filterable project catalogue.
- `/updates` — public engineering and delivery updates.
- `/services` and `/custom-software-development-tanzania` — service discovery.
- `/pricing` — pricing and comparison information.
- `/resume` and `/software-developer-tanzania` — career profile and CV.
- `/contact` and `/thank-you` — enquiry submission and confirmation.
- `/privacy`, `/terms`, `/404`, and the existing project case-study routes.
- `/updates.xml`, `/updates.json`, `/sitemap.xml`, and `/robots.txt`.

The migration must retain canonical URLs, metadata, structured data, RSS discovery, internal links, PDF CV delivery, and existing API contracts. Use redirects only when a route cannot be preserved directly.

## 6. Implementation phases and acceptance gates

### Phase 0 — Baseline and architecture (this commit)
- Record the repository baseline, framework choice, design references, route inventory, and compatibility requirements.
- Keep all work on `feat/portfolio-global-transformation-2026-12-24`.

### Phase 1 — Framework foundation
- Add a reproducible Next.js 16 / React / TypeScript toolchain on the feature branch.
- Add lint, type-check, unit-test, and production-build scripts.
- Establish App Router layouts, semantic tokens, typography, shared navigation/footer, error/not-found handling, and accessible primitives.
- Do not point Vercel's production configuration at the new app or change the production branch.

### Phase 2 — Experience and route migration
- Rebuild the home, about, projects, updates, services, pricing, resume, contact, and legal pages.
- Use typed content data and reusable case-study layouts.
- Preserve the two distinct audiences and verified project destinations.
- Keep BizFlow AI private and excluded from public project links unless the owner explicitly makes it public.

### Phase 3 — Data and API compatibility
- Migrate GitHub/project discovery and public update feeds with caching, timeout, validation, and graceful empty/error states.
- Port contact and deployment endpoints only after request/response contract tests pass.
- Keep all secrets server-side; preserve rate limiting, honeypot, data minimization, and current email delivery semantics.
- Do not change Supabase projects, permissions, or environment secrets.

### Phase 4 — Quality and release readiness
- Run existing Node tests, unit tests, type checks, lint, production build, Playwright journeys, accessibility checks, link checks, and Lighthouse mobile/desktop.
- Validate all routes, metadata, structured data, PDF download, project links, contact form, reduced motion, keyboard navigation, and responsive layouts.
- Compare performance against the recorded production baseline; do not claim gains without measured evidence.

### Phase 5 — Review and handoff
- Open a focused pull request with a complete migration summary and test evidence.
- Do not merge, change production settings, or deploy to production without explicit owner approval.

## 7. Non-negotiable content and identity constraints

- Keep the professional name **John Charles Sarwi**, job title **Software Developer**, and business name **JOHN ONLINE SERVICES AND APPLICATIONS**.
- Keep the location **Moshi, Kilimanjaro, Tanzania**; never replace it with Dar es Salaam.
- Preserve the existing page names, project names, and accurate facts. Do not invent experience, rankings, client outcomes, customer counts, performance metrics, or certifications.
- Preserve the dark identity and the existing preference for vivid multicolour motion, while improving hierarchy, whitespace, typography, and consistency.
- Keep live project links only when verified. Keep private projects private.
- Do not merge or deploy without explicit approval.

## 8. Definition of done

The transformation is complete only when all public routes and core workflows work on the new stack; all existing content and API contracts are preserved; responsive, accessibility, SEO, security, and performance gates pass; the pull request contains reviewable commits and reproducible test evidence; and the production site remains unchanged until the owner authorizes release.
