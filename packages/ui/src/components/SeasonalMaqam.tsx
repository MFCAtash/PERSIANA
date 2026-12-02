'use client';
import { useEffect } from 'react';

export type Season = 'nowruz' | 'yalda' | 'mehrgan' | null;

/**
 * E-06 «مقام فصلی» — a very subtle seasonal light on the same fixed theme.
 * Sets `data-season` on <html> after mount (no hydration mismatch, no flash).
 * The three windows are approximate Gregorian dates around Nowruz, Yalda and
 * Mehrgan; no calendar service, no geolocation, no tracking.
 */
export function seasonForDate(date: Date): Season {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month === 3 && day >= 19 && day <= 23) return 'nowruz';
  if (month === 10 && day >= 5 && day <= 9) return 'mehrgan';
  if (month === 12 && day >= 19 && day <= 22) return 'yalda';
  return null;
}

export function SeasonalMaqam() {
  useEffect(() => {
    const season = seasonForDate(new Date());
    const root = document.documentElement;
    if (season) root.setAttribute('data-season', season);
    else root.removeAttribute('data-season');
    return () => root.removeAttribute('data-season');
  }, []);
  return null;
}
