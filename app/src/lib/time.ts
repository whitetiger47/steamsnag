import { useEffect, useState } from 'react';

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
export function countdown(msLeft: number) {
  const p = parts(msLeft);
  if (p.d > 0) return `${p.d}d ${pad(p.h)}h ${pad(p.m)}m`;
  if (p.h > 0) return `${p.h}h ${pad(p.m)}m ${pad(p.s)}s`;
  return `${p.m}m ${pad(p.s)}s`;
}

export const pad2 = pad;

export function ago(iso: string, now = Date.now()) {
  const days = Math.floor((now - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function endLabel(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// "3 days left", for a picture that can't tick.
export function roughlyLeft(msLeft: number) {
  const h = Math.max(1, Math.round(msLeft / 3600000));
  return h < 48 ? `${h} ${h === 1 ? 'hour' : 'hours'} left` : `${Math.round(h / 24)} days left`;
}

export const URGENT_MS = 24 * 3600 * 1000;

export function formatValue(cents: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(cents / 100);
  } catch {
    return `${Math.round(cents / 100)} ${currency}`;
  }
}
