import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('Google Ads constants', () => {
  it('defaults to the production Ads ID and conversion label', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', undefined);
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LABEL', undefined);
    const ads = await import('../../src/lib/google-ads');
    expect(ads.GOOGLE_ADS_ID).toBe('AW-18513687675');
    expect(ads.GOOGLE_ADS_CONVERSION_LABEL).toBe('Yk0uCM35gZ0dEPvogfxE');
    expect(ads.GOOGLE_ADS_SEND_TO).toBe(
      'AW-18513687675/Yk0uCM35gZ0dEPvogfxE',
    );
    expect(ads.GOOGLE_ADS_CONSENT_DENIED_REGIONS).toContain('GB');
    expect(ads.GOOGLE_ADS_CONSENT_DENIED_REGIONS).toContain('CH');
  });

  it('accepts valid public env overrides', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', 'AW-11111111111');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LABEL', 'TestLabel123');
    const ads = await import('../../src/lib/google-ads');
    expect(ads.GOOGLE_ADS_SEND_TO).toBe('AW-11111111111/TestLabel123');
  });

  it('ignores invalid public env overrides', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', 'not-an-aw-id');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LABEL', 'bad label');
    const ads = await import('../../src/lib/google-ads');
    expect(ads.GOOGLE_ADS_SEND_TO).toBe(
      'AW-18513687675/Yk0uCM35gZ0dEPvogfxE',
    );
  });
});
