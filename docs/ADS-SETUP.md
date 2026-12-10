# Google Tag Manager and Google Ads conversion

Installed on every page:

- GTM container `GTM-KP59SXS6` (official head loader + body noscript)
- Direct Google Ads gtag.js for `AW-18513687675` (defaults in `src/lib/google-ads.ts`; overridable with `NEXT_PUBLIC_GOOGLE_ADS_ID` / `NEXT_PUBLIC_GOOGLE_ADS_LABEL`)

The direct Ads tag is the reliable conversion path. GTM may still hold other tags; do not also fire the same lead conversion as a primary action from GTM or an imported GA4 event.

## Consent Mode v2

Defaults are **granted** outside the EEA/UK/Switzerland, and **denied** inside those regions (`wait_for_update: 500`). The cookie banner still updates consent via `gtag('consent','update',…)` on accept/decline. Denied visitors can still send cookieless conversion pings.

Accept grants `analytics_storage` and `ad_storage` (ad user data / personalization stay denied). Decline denies all four and clears recognizable first-party Google cookies.

## Lead conversion

After `/api/leads` accepts a submission (`accepted === true` + `eventId`), the site:

1. Pushes `evaluation_lead_submitted` + `event_id` to `dataLayer` **only if** analytics cookies were allowed (unchanged).
2. Always calls `gtag('event','conversion',{ send_to:'AW-18513687675/Yk0uCM35gZ0dEPvogfxE', value:1.0, currency:'USD', transaction_id:eventId })` — **not** gated on the cookie banner.
3. Waits for `event_callback` (1s timeout fallback), then routes to `/thank-you`.
4. Keeps a pending `eventId` so `/thank-you` can flush once if needed; session + in-memory dedupe prevent refresh double-counts.

Rejected submissions and direct thank-you visits do not convert.

## Verify on a preview

1. Open the preview with Tag Assistant or DevTools Network.
2. Submit the evaluation form successfully.
3. Confirm a request to `googleadservices.com/pagead/conversion` (or gtag conversion) whose label includes `Yk0uCM35gZ0dEPvogfxE`, with the server `eventId` as transaction id.
4. Refresh `/thank-you` and confirm the conversion is not sent again.

GCLID and allowlisted UTM/campaign parameters remain on the CRM request. No contact or athlete details are sent to Google tags. Enhanced conversions stay off.
