# Handover

## What changed
- Fire Google Ads conversion `AW-18513687675/Yk0uCM35gZ0dEPvogfxE` on every successful `/api/leads` accept, not gated by the cookie banner.
- Load gtag.js for the Ads ID alongside GTM; region-aware Consent Mode defaults (denied EEA/UK/CH, granted elsewhere).
- Survive navigation with `event_callback` + 1s timeout; thank-you flushes a pending conversion once (deduped).

## Why
Live site had GTM linked to Ads but never sent the conversion label; campaign showed clicks with zero conversions.

## Files touched
- `src/lib/google-ads.ts`, `src/lib/tracking.ts`
- `src/components/google-tag.tsx`, `src/components/lead-form.tsx`, `src/components/ads-conversion.tsx`
- `src/app/thank-you/page.tsx`, `src/app/privacy/page.tsx`
- Tests, `docs/ADS-SETUP.md`, `docs/INTEGRATIONS.md`, `docs/SECURITY.md`, `README.md`, `.env.example`

## Pending
- Confirm on a Vercel preview with Tag Assistant / Network that `pagead/conversion` includes label `Yk0uCM35gZ0dEPvogfxE`.
- Ensure GTM does not also primary-count the same lead conversion.
- Do not merge until preview verification is done.

## CI note
Pre-existing axe `color-contrast` on white-on-`#f01b1e` CTAs failed validate on main. Button / mobile-bar backgrounds darkened to `#d01619` so local Playwright is green.
