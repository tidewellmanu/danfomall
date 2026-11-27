# Danfo Mall.com — Nigeria marketplace

English, mobile-first classifieds marketplace frontend with a Sprzedajemy-style information architecture, Danfo Mall branding, CMS/admin area and a production-oriented Supabase + Bachs featured-listing payment architecture.

## Frontend

- HTML5
- CSS3
- Vanilla JavaScript
- No React / Next.js / Nuxt / npm required for the static frontend
- Responsive layouts for desktop, tablet and small Nigerian mobile screens
- Mobile bottom navigation
- Sticky mobile search
- Lazy-loaded listing images
- Accessible labels/focus states
- Deal of the day
- Featured/priority listing sorting
- Advertisement slider
- Promotion slider
- Category directory
- Search/filter pages
- Listing detail/gallery
- Favourites
- Add-listing flow
- Business pages
- Help, safety, privacy and terms pages
- LocalStorage demo data layer
- Optional Supabase Auth browser integration
- Danfo Mall Assistant chatbot UI

## SEO / AI discovery

- Page-specific title and description metadata
- Canonical URLs
- Open Graph / Twitter metadata
- WebSite + SearchAction JSON-LD
- Product JSON-LD on listing detail pages
- `robots.txt`
- `sitemap.xml`
- `llms.txt` for AI/answer-engine discovery
- `security.txt`
- Semantic headings and internal category links

SEO foundations improve crawlability and discoverability but cannot guarantee a particular search ranking.

## Admin / CMS

Open `admin/index.html`.

Included areas:

- Dashboard
- Homepage & CMS
- Listings
- Categories
- Users & businesses
- Messages
- Reports & moderation
- Advertising
- Payments & featured listings
- Pages & content
- Site settings

The supplied HTML-only admin is a prototype UI. For production, enforce administrator roles with Supabase Auth/RLS/Edge Functions. Never rely on browser localStorage for administrator security.

## Featured listing monetisation

Business rule:

- Price: **₦50.00**
- Duration: **7 days**
- Currency: **NGN**
- Priority: `active_featured DESC, created_at DESC`
- Expired featured records are never treated as active in the discovery view.

Frontend page:

`advertise.html?listing_id=<LISTING_ID>`

Payment return page:

`payment-result.html`

## Supabase production backend

`supabase/migrations/202609240001_featured_listings_payments.sql` contains:

- `listings.is_featured`
- `listings.featured_until`
- `payments` ledger
- unique client references
- Bachs checkout and event reference tracking
- payment status constraints
- indexes
- atomic `complete_feature_payment(...)` RPC
- `expire_featured_listings()` cleanup function
- `marketplace_discovery` view
- daily pg_cron cleanup
- payment RLS

Edge Functions:

- `supabase/functions/initiate-bachs-payment`
- `supabase/functions/bachs-webhook`
- `supabase/functions/expire-featured`

The webhook does not trust a browser redirect. It verifies the signed Bachs webhook against the raw request body before the atomic PostgreSQL completion function activates the listing. Inspect actual sandbox event payloads and run the documented payment test matrix before production.

## Bachs credentials

Never expose these in frontend code:

- `BACHS_API_KEY`
- `BACHS_WEBHOOK_SECRET`
- `BACHS_API_BASE_URL`
- `SITE_URL`

Set them as Supabase Edge Function secrets. See `docs/production-setup.md` and `.env.example`.

The Bachs API base URL is configured through `BACHS_API_BASE_URL`; use `https://sandbox-api.bachs.io` for tests and `https://api.bachs.io` for production.

## Supabase browser configuration

Edit `assets/js/config.js` with only:

- `SUPABASE_URL`
- Supabase publishable key

Never place a Supabase secret/service-role key in this file.

## Important production note

The static frontend is deliberately dependency-free. Production deployment should connect the same UI to Supabase Auth, PostgreSQL, Storage and Edge Functions. The payment implementation is ready for that architecture but requires your real Bachs merchant credentials and your actual Supabase project before live transactions can occur.
