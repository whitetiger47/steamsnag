import { useEffect, useState } from 'react';

import type { Strings } from './i18n';

// Re-renders every `ms` milliseconds so countdowns tick.
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function parts(msLeft: number) {
  const s = Math.max(0, Math.floor(msLeft / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

// "1d 04h 12m" above a day, "5h 40m 12s" below.
export function countdown(msLeft: number, { units: u }: Strings) {
  const p = parts(msLeft);
  if (p.d > 0) return `${p.d}${u.d} ${pad(p.h)}${u.h} ${pad(p.m)}${u.m}`;
  if (p.h > 0) return `${p.h}${u.h} ${pad(p.m)}${u.m} ${pad(p.s)}${u.s}`;
  return `${p.m}${u.m} ${pad(p.s)}${u.s}`;
}

export const pad2 = pad;

export const ago = (iso: string, t: Strings, now = Date.now()) => t.ago(Math.floor((now - new Date(iso).getTime()) / 86400000));

export function shortDate(iso: string, t: Strings) {
  return new Date(iso).toLocaleDateString(t.locale, { month: 'short', day: 'numeric' });
}

export function endLabel(iso: string, t: Strings) {
  return new Date(iso).toLocaleString(t.locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// "3 days left", for a picture that can't tick.
export function roughlyLeft(msLeft: number, t: Strings) {
  const h = Math.max(1, Math.round(msLeft / 3600000));
  return h < 48 ? t.hoursLeft(h) : t.daysLeft(Math.round(h / 24));
}

export const URGENT_MS = 24 * 3600 * 1000;

export function formatValue(cents: number, currency: string, t: Strings) {
  try {
    return new Intl.NumberFormat(t.locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(cents / 100);
  } catch {
    return `${Math.round(cents / 100)} ${currency}`;
  }
}
