# Danfo Mall — Nigeria migration notes

This archive has been rebranded as Danfo Mall and its platform currency is NGN. The Bachs hosted checkout and signed-webhook code has been added for featured-listing payments.

## Before production

1. Set the final Danfo Mall domain. Several SEO canonical URLs and sitemap references still use the former domain and must be replaced.
2. Supply Bachs sandbox/live API keys and webhook signing secret through Supabase Edge Function secrets. Enable NGN and the required payment corridors in the Bachs dashboard.
3. Apply the SQL migrations in order and deploy the new `initiate-bachs-payment` and `bachs-webhook` functions. The older Hubtel Edge Functions have been removed from this archive.
4. Inspect real Bachs sandbox webhook payloads and verify the exact amount, currency and reference fields parsed by the handler. Test retries, expired sessions, duplicate delivery and invalid signatures.
5. Confirm the featured listing price. The code retains the pre-existing nominal price of ₦50 for seven days; confirm this amount meets Bachs' current minimum transaction amount and is commercially intended.
6. Complete all `[INSERT ...]` legal operator/contact placeholders. Have Nigerian counsel review the Terms, Privacy, Returns and Refunds, Seller Agreement and Cookie Policy against the actual operating model.
7. Verify cookie scripts, personal-data flows, retention, international transfers, data-controller registration status and NDPC obligations before launch.

The legal pages are compliance-oriented working drafts, not a legal opinion or a certification of compliance.
