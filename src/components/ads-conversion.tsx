'use client';

import { useEffect } from 'react';
import { flushPendingAdsConversion } from '@/lib/tracking';

export function AdsConversion() {
  useEffect(() => {
    void flushPendingAdsConversion();
  }, []);
  return null;
}
