# Boomer AI Boot Camp funnel

Marketing and delivery funnel for Boomer AI Boot Camp, a 66-lesson video
course that teaches adults 60+ to use AI safely.

## Stack

- Cloudflare Pages (static site in `public/`, serverless Functions in
  `functions/`, config in `wrangler.toml`)
- Stripe Checkout + one-click upsell/downsell via off-session PaymentIntents,
  webhook on `checkout.session.completed`
- Resend for transactional + scheduled marketing email
- Cloudflare KV for nurture-sequence cancellation and webhook dedupe

## Layout

- `public/` - funnel pages (optin, sales, checkout, upsell/downsell, member
  course pages, taster lessons, downloads)
- `functions/` - `_middleware.js` (member gate, video range support, security
  headers), `api/` (optin, checkout, oneclick, webhook, access, health),
  `_emails.js` / `_year.js` (a full year of email sequences)
- `SEO-LAUNCH-NOTES.md` - the launch flip checklist

## Configuration (set as Pages secrets/vars; no values in this repo)

STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY, RESEND_CANCEL_KEY,
ACCESS_SECRET, SITE_URL, PRICE_COURSE, PRICE_BUMP, AMOUNT_UPSELL,
AMOUNT_DOWNSELL, SEND_TO_LEADS, SEND_TO_BUYERS, ALLOWED_TEST_EMAILS,
BRAND_POSTAL

## Privacy note

This repo is identity-scrubbed for public hosting: support contact is the
brand address, instructor first name is the pen name, and postal address and
test inboxes are injected via environment variables at deploy time
(BRAND_POSTAL, ALLOWED_TEST_EMAILS). The CI scrub check fails any push that
reintroduces personal identifiers.

## Videos

`public/video/*.mp4` (the lesson videos) are not in git; they deploy with the
private source bundle. Posters (`public/video/posters/`) are in git.
