# Danfo Mall — Nigerian production setup

## Important deployment state
The source now contains a Bachs hosted-checkout integration in Supabase Edge Functions and draft Nigerian legal pages. It is **not live-ready until you supply real Bachs credentials, your deployed Danfo Mall domain, a Supabase project, and complete the checklist below**. No live payment has been run from this archive.

## 1. Database
Apply migrations in order to the existing project:

1. `202609240001_featured_listings_payments.sql` (if not already applied)
2. `202611270001_currency_ngn.sql` (preserves historical GHS rows; does not relabel them)
3. `202611270002_bachs_payments.sql`

For a fresh project, use the supplied schema and then apply the later migrations. Confirm the payment table has `bachs_checkout_id` and `bachs_event_id`.

## 2. Bachs credentials and environment
Create a Bachs account and create separate sandbox/live API keys and webhook destinations in the Bachs Developer Portal. Store secrets only as Supabase Edge Function secrets. Never place them in HTML, JavaScript, Git or public hosting variables.

Sandbox settings:

```sh
supabase secrets set BACHS_API_KEY=sk_sandbox_REPLACE_ME
supabase secrets set BACHS_WEBHOOK_SECRET=whsec_REPLACE_ME
supabase secrets set BACHS_API_BASE_URL=https://sandbox-api.bachs.io
supabase secrets set SITE_URL=https://YOUR-REAL-DANFO-DOMAIN
supabase secrets set ALLOWED_ORIGIN=https://YOUR-REAL-DANFO-DOMAIN
```

For production, use your live key, live webhook signing secret and `https://api.bachs.io`. Confirm your Bachs organisation has NGN enabled and that the account is permitted to accept `NGN_CARD` and `NGN_BANK_TRANSFER`. The integration offers those two corridors only; availability depends on your Bachs account configuration.

## 3. Deploy Edge Functions

```sh
supabase functions deploy initiate-bachs-payment --no-verify-jwt
supabase functions deploy bachs-webhook --no-verify-jwt
supabase functions deploy expire-featured --no-verify-jwt
```

The initiate function independently validates the Supabase user, listing ownership and listing status, creates a pending NGN ledger row, then creates a Bachs checkout session using the fixed server-side amount of NGN 50. The browser never receives the Bachs secret key.

## 4. Register Bachs webhook
In Bachs Developer Portal, register this HTTPS endpoint:

`https://YOUR-PROJECT.supabase.co/functions/v1/bachs-webhook`

Subscribe to `checkout.completed` and `collection.succeeded`. Copy the endpoint signing secret into `BACHS_WEBHOOK_SECRET`. The function verifies Bachs' HMAC-SHA256 signature against the raw request body, enforces a 300-second timestamp tolerance, checks NGN 50 against the pending ledger, and invokes the atomic database completion function. Never activate a listing based on a browser redirect alone.

**Integration verification required:** Before accepting live payments, make sandbox test transactions and inspect the exact `checkout.completed`/`collection.succeeded` payloads delivered by your Bachs account. Confirm the payload exposes `reference`, `amount` and `currency` in the locations parsed by `bachs-webhook/index.ts`. If Bachs sends a different event shape, adjust the parser against the official event payload; do not loosen signature or amount checks. Test duplicate delivery, failed payment, expired checkout, wrong currency, wrong amount and forged webhook cases.

## 5. Frontend and domain
Set `assets/js/config.js` to your Supabase project URL and publishable key. Set the Supabase Edge Function secrets `SITE_URL` and `ALLOWED_ORIGIN` to the actual deployed Danfo Mall HTTPS origin. Update all canonical URLs, sitemap, robots, manifest, email addresses and support contacts after choosing the final domain. The current source archive still contains the former `trotromall.com` canonical domain in some SEO metadata; it must be replaced before production launch.

## 6. Legal and operational launch checklist
- Complete every `[INSERT ...]` field in Terms, Privacy, Refunds, Seller Agreement and Cookie Policy.
- Have Nigerian counsel approve the documents and business model.
- Verify actual cookie/analytics scripts and implement consent controls where required.
- Publish the operator's legal name, registration details, Nigerian address and working support/privacy contacts.
- Confirm whether the operator is a data controller/processor of major importance and whether NDPC registration, DPO appointment and compliance audit returns apply.
- Complete data inventory, retention schedule, processor agreements, cross-border transfer assessment and breach-response process.
- Confirm product-category restrictions, seller verification, consumer complaint handling, tax and delivery processes.
- Test Bachs sandbox checkout and webhook flows before switching to live credentials.

## 7. Current feature pricing
Featured placement is configured as NGN 50 for seven days, matching the existing project value. Confirm this commercial price is intentional before launch. A third-party Bachs integration guide reports a possible NGN 1,000 minimum checkout amount; verify the current minimum directly with Bachs before relying on the retained NGN 50 fee.
