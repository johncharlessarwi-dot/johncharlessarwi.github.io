# Contact form storage and protection

This portfolio supports server-side Supabase persistence, atomic rate limiting, Cloudflare Turnstile verification, and the existing Google Apps Script email notification path.

## Isolated Supabase setup

Do not reuse or modify an existing application database. Create a dedicated Supabase project for portfolio enquiries, then run database/contact-submissions.sql once in its SQL Editor.

The SQL creates:
- public.contact_submissions, with RLS enabled and no access for anon or authenticated.
- private.contact_rate_limits, which stores only an HMAC of the client IP and a 10-minute counter.
- public.submit_contact_submission(jsonb, text), an RPC callable only by service_role; it atomically limits submissions to five per 10 minutes per IP hash and inserts the enquiry.

The browser never receives the service-role key and cannot read submissions.

## Vercel environment variables

Set these only in the Vercel server environment:

| Variable | Purpose |
|---|---|
| SUPABASE_URL | Dedicated project's HTTPS URL |
| SUPABASE_SERVICE_ROLE_KEY | Server-only service-role secret |
| RATE_LIMIT_HASH_SECRET | Long random secret used to HMAC IP identifiers |
| TURNSTILE_SITE_KEY | Public Cloudflare Turnstile site key returned by /api/contact-config |
| TURNSTILE_SECRET_KEY | Server-only Turnstile verification secret |
| GOOGLE_APPS_SCRIPT_URL | Existing Apps Script notification endpoint |
| ORDER_WEBHOOK_SECRET | Existing server-only webhook secret |

Never prefix a service-role key, Turnstile secret, or webhook secret with NEXT_PUBLIC_ or place it in HTML/JavaScript.

If Supabase is configured, the API persists first and then attempts the email notification. If the notification endpoint is unavailable, the enquiry remains saved and the API returns success with notificationSent: false. If Supabase is not configured, the current Apps Script path remains as a compatibility fallback with a best-effort in-memory rate limiter; that fallback is not a distributed database rate limiter.

## Turnstile

The form fetches the public site key from GET /api/contact-config. When the key is present, it renders Cloudflare Turnstile and sends the response token to POST /api/contact. The API verifies the token with Cloudflare using the secret key. If no Turnstile secret is configured, the widget stays hidden and the existing honeypot plus rate limiting remain active.

## Privacy and retention

Only a keyed IP hash is stored for rate limiting; raw IP addresses are not stored in the contact table. The submission table stores the details needed to respond to the enquiry. Choose and publish a retention period before enabling production persistence; the current SQL intentionally does not invent one.
