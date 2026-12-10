import { attributionKeys } from './campaign';
import { GOOGLE_ADS_SEND_TO } from './google-ads';

export type AnalyticsEvent =
  | 'evaluation_lead_submitted'
  | 'click_to_call'
  | 'form_start'
  | 'form_validation_error'
  | 'primary_cta_click';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const emittedLeadEvents = new WeakMap<Window, Set<string>>();
const emittedAdsConversions = new WeakMap<Window, Set<string>>();
const PENDING_ADS_CONVERSION = 'parisi-ads-conversion-pending';
const ADS_CONVERSION_TIMEOUT_MS = 1000;

export function analyticsAllowed() {
  try {
    const state = JSON.parse(localStorage.getItem('parisi-consent') || 'null');
    return state?.allowed === true && Date.now() - state.at < 180 * 86400000;
  } catch {
    return false;
  }
}

function rememberedSet(map: WeakMap<Window, Set<string>>) {
  const existing = map.get(window);
  if (existing) return existing;
  const created = new Set<string>();
  map.set(window, created);
  return created;
}

function conversionStorageKey(eventId: string) {
  return `parisi-conversion:${eventId}`;
}

function adsConversionStorageKey(eventId: string) {
  return `parisi-ads-conversion:${eventId}`;
}

function alreadyRecorded(
  eventId: string,
  memory: Set<string>,
  storageKey: string,
) {
  if (memory.has(eventId)) return true;
  try {
    return sessionStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

function markRecorded(
  eventId: string,
  memory: Set<string>,
  storageKey: string,
) {
  memory.add(eventId);
  try {
    sessionStorage.setItem(storageKey, '1');
  } catch {
    /* Memory dedupe still covers this page lifetime. */
  }
}

export function track(
  event: AnalyticsEvent,
  extra: { event_id?: string; placement?: string } = {},
) {
  if (!analyticsAllowed()) return;
  if (event === 'evaluation_lead_submitted') {
    if (!extra.event_id) return;
    const emitted = rememberedSet(emittedLeadEvents);
    if (
      alreadyRecorded(
        extra.event_id,
        emitted,
        conversionStorageKey(extra.event_id),
      )
    )
      return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...extra });
    markRecorded(
      extra.event_id,
      emitted,
      conversionStorageKey(extra.event_id),
    );
    return;
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...extra });
}

export function queuePendingAdsConversion(eventId: string) {
  if (!eventId) return;
  try {
    sessionStorage.setItem(PENDING_ADS_CONVERSION, eventId);
  } catch {
    /* Thank-you recovery is best-effort when storage is blocked. */
  }
}

export function trackAdsConversion(eventId: string): Promise<void> {
  if (!eventId) return Promise.resolve();
  const emitted = rememberedSet(emittedAdsConversions);
  if (alreadyRecorded(eventId, emitted, adsConversionStorageKey(eventId))) {
    try {
      sessionStorage.removeItem(PENDING_ADS_CONVERSION);
    } catch {
      /* ignore */
    }
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      markRecorded(eventId, emitted, adsConversionStorageKey(eventId));
      try {
        sessionStorage.removeItem(PENDING_ADS_CONVERSION);
      } catch {
        /* ignore */
      }
      resolve();
    };

    const timer = window.setTimeout(finish, ADS_CONVERSION_TIMEOUT_MS);
    try {
      window.gtag?.('event', 'conversion', {
        send_to: GOOGLE_ADS_SEND_TO,
        value: 1.0,
        currency: 'USD',
        transaction_id: eventId,
        event_callback: () => {
          window.clearTimeout(timer);
          finish();
        },
      });
      if (typeof window.gtag !== 'function') {
        window.clearTimeout(timer);
        finish();
      }
    } catch {
      window.clearTimeout(timer);
      finish();
    }
  });
}

export function flushPendingAdsConversion() {
  let eventId: string | null = null;
  try {
    eventId = sessionStorage.getItem(PENDING_ADS_CONVERSION);
  } catch {
    return Promise.resolve();
  }
  if (!eventId) return Promise.resolve();
  return trackAdsConversion(eventId);
}

export function attribution() {
  const current = Object.fromEntries(
    attributionKeys.flatMap((key) => {
      const value = new URLSearchParams(location.search).get(key);
      return value && value.length <= 250 && !/[\u0000-\u001f<>]/.test(value)
        ? [[key, value]]
        : [];
    }),
  );
  // Without analytics consent, use only this request's URL values; no attribution storage.
  if (!analyticsAllowed()) return current;
  try {
    if (Object.keys(current).length)
      sessionStorage.setItem(
        'parisi-attribution',
        JSON.stringify({ at: Date.now(), values: current }),
      );
    const stored = JSON.parse(
      sessionStorage.getItem('parisi-attribution') || 'null',
    );
    if (stored && Date.now() - stored.at < 1800000)
      return stored.values as Record<string, string>;
    sessionStorage.removeItem('parisi-attribution');
  } catch {
    /* Storage is optional. */
  }
  return current;
}
