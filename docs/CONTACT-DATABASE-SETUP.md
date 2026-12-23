# Portfolio enquiry storage setup

The contact endpoint can persist enquiries to a dedicated Supabase Postgres project before sending the existing Google Apps Script email notification.

## Required Vercel environment variables

Set these in the portfolio Vercel project for Production, Preview and Development as appropriate:

- `SUPABASE_URL`: the HTTPS project URL, for example `https://<project-ref>.supabase.co`.
- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role secret. Keep it server-side only; never prefix it with `NEXT_PUBLIC_`, commit it, or expose it in browser code.
- `PORTFOLIO_ENQUIRY_DATABASE_REQUIRED=true`: makes the endpoint fail closed if database storage is unavailable or not configured.

Keep the existing `GOOGLE_APPS_SCRIPT_URL` and `ORDER_WEBHOOK_SECRET` variables for email delivery.

## Database migration

Apply `supabase/migrations/20261223000000_create_portfolio_enquiries.sql` to the dedicated portfolio database using the Supabase migration workflow. The migration creates:

- `portfolio_enquiries`: enquiry records and email-notification status.
- `portfolio_enquiry_rate_limits`: HMAC-hashed request fingerprints, not raw IP addresses.
- `consume_portfolio_enquiry_rate_limit`: atomic limit of three requests per fingerprint per ten-minute window.

Both tables have RLS enabled and no anonymous/authenticated access policies. Only the server-side service role is granted the required privileges.

## Request flow

1. Validate and normalize the submitted fields on the Vercel serverless endpoint.
2. Hash the client IP with HMAC-SHA256 using the existing webhook secret.
3. Ask Postgres to enforce the shared rate limit.
4. Insert the enquiry with `notification_status=pending`.
5. Send the existing email notification and customer acknowledgement through Google Apps Script.
6. Mark the database record as `sent` after Apps Script confirms delivery.

If the email service fails after the database insert, the enquiry remains stored with `notification_status=pending` for later review. The endpoint does not expose the service-role key to the browser.

## Rollout

Do not set `PORTFOLIO_ENQUIRY_DATABASE_REQUIRED=true` until the migration has been applied and the two Supabase environment variables are configured in Vercel. Until then, the current email-only workflow remains available for backward compatibility.
