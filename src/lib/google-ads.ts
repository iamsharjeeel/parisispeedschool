const adsIdPattern = /^AW-\d+$/;
const labelPattern = /^[A-Za-z0-9_-]+$/;

function envOrDefault(name: string, fallback: string, pattern: RegExp) {
  const value = process.env[name]?.trim();
  return value && pattern.test(value) ? value : fallback;
}

export const GOOGLE_ADS_ID = envOrDefault(
  'NEXT_PUBLIC_GOOGLE_ADS_ID',
  'AW-18513687675',
  adsIdPattern,
);

export const GOOGLE_ADS_CONVERSION_LABEL = envOrDefault(
  'NEXT_PUBLIC_GOOGLE_ADS_LABEL',
  'Yk0uCM35gZ0dEPvogfxE',
  labelPattern,
);

export const GOOGLE_ADS_SEND_TO = `${GOOGLE_ADS_ID}/${GOOGLE_ADS_CONVERSION_LABEL}`;

export const GOOGLE_ADS_CONSENT_DENIED_REGIONS = [
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IS',
  'IE',
  'IT',
  'LV',
  'LI',
  'LT',
  'LU',
  'MT',
  'NL',
  'NO',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
  'GB',
  'CH',
] as const;
