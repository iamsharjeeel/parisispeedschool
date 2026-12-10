import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  flushPendingAdsConversion,
  queuePendingAdsConversion,
  track,
  trackAdsConversion,
} from '../../src/lib/tracking';
import { GOOGLE_ADS_SEND_TO } from '../../src/lib/google-ads';

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal('window', {
    dataLayer: [],
    gtag: undefined as undefined | ((...args: unknown[]) => void),
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  });
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify({ allowed: true, at: Date.now() }),
  });
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => {
      storage.delete(key);
    },
  });
  vi.stubEnv('NEXT_PUBLIC_GTM_ID', undefined);
  vi.stubEnv('NEXT_PUBLIC_GA4_ID', undefined);
  vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', undefined);
  vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LABEL', undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('confirmed lead dataLayer events', () => {
  it('pushes the confirmed event without any tag environment variables', () => {
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    expect(window.dataLayer).toEqual([
      { event: 'evaluation_lead_submitted', event_id: 'accepted-lead' },
    ]);
  });
  it('deduplicates by the server event ID and requires that ID', () => {
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    track('evaluation_lead_submitted');
    expect(window.dataLayer).toHaveLength(1);
  });
  it('does not emit a dataLayer conversion without analytics consent', () => {
    vi.stubGlobal('localStorage', { getItem: () => null });
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    expect(window.dataLayer).toEqual([]);
  });
  it('emits once per accepted ID when deduplication storage reads fail', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    });
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    track('evaluation_lead_submitted', { event_id: 'another-lead' });
    expect(window.dataLayer).toEqual([
      { event: 'evaluation_lead_submitted', event_id: 'accepted-lead' },
      { event: 'evaluation_lead_submitted', event_id: 'another-lead' },
    ]);
  });
  it('emits once when deduplication storage writes fail', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    });
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    track('evaluation_lead_submitted', { event_id: 'accepted-lead' });
    expect(window.dataLayer).toHaveLength(1);
  });
});

describe('Google Ads lead conversions', () => {
  it('fires the Ads conversion without analytics consent', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null });
    const calls: unknown[][] = [];
    window.gtag = (...args: unknown[]) => {
      calls.push(args);
      const payload = args[2] as { event_callback?: () => void };
      payload.event_callback?.();
    };
    await trackAdsConversion('accepted-lead');
    expect(calls).toEqual([
      [
        'event',
        'conversion',
        expect.objectContaining({
          send_to: GOOGLE_ADS_SEND_TO,
          value: 1.0,
          currency: 'USD',
          transaction_id: 'accepted-lead',
        }),
      ],
    ]);
  });
  it('deduplicates Ads conversions across submit and thank-you recovery', async () => {
    const calls: unknown[][] = [];
    window.gtag = (...args: unknown[]) => {
      calls.push(args);
      const payload = args[2] as { event_callback?: () => void };
      payload.event_callback?.();
    };
    queuePendingAdsConversion('accepted-lead');
    await trackAdsConversion('accepted-lead');
    await flushPendingAdsConversion();
    await trackAdsConversion('accepted-lead');
    expect(calls).toHaveLength(1);
  });
  it('uses the event_callback timeout path when gtag never callbacks', async () => {
    vi.useFakeTimers();
    const calls: unknown[][] = [];
    window.gtag = (...args: unknown[]) => {
      calls.push(args);
    };
    const pending = trackAdsConversion('timeout-lead');
    await vi.advanceTimersByTimeAsync(1000);
    await pending;
    expect(calls).toHaveLength(1);
    vi.useRealTimers();
  });
});
