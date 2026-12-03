import { User } from '@/src/types';
import { t } from '@/src/i18n';

/** "350 m", "1.2 km", "18 km"; in Turkish "1,2 km" and "1.200 km" */
export function formatDistance(meters?: number | null): string | null {
  if (meters == null || !Number.isFinite(meters)) return null;
  if (meters < 950) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  const km = meters / 1000;
  if (km < 10) return `${km.toFixed(1).replace('.', t.format.decimalSeparator)} km`;
  return `${String(Math.round(km)).replace(/\B(?=(\d{3})+(?!\d))/g, t.format.thousandsSeparator)} km`;
}

/** "21 Nov 2026", in Turkish "21 Kas 2026" */
export function formatDate(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(t.format.dateLocale, { day: 'numeric', month: 'short', year: 'numeric' });
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/**
 * "Just now", "5 minutes ago", "3 hours ago", "Yesterday", "4 days ago", and after a week the date:
 * "21 Nov", with the year when it isn't this one. Days follow the calendar, so a place saved late last
 * night is "Yesterday" even when it was only a few hours ago.
 */
export function formatTimeAgo(iso?: string | null, now: Date = new Date()): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const elapsed = now.getTime() - date.getTime();
  // Also covers a phone whose clock is slightly behind the server's
  if (elapsed < MINUTE) return t.time.justNow;
  if (elapsed < HOUR) return t.time.minutesAgo(Math.floor(elapsed / MINUTE));

  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
  if (days === 0) return t.time.hoursAgo(Math.floor(elapsed / HOUR));
  if (days === 1) return t.time.yesterday;
  if (days < 7) return t.time.daysAgo(days);
  return date.toLocaleDateString(t.format.dateLocale, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

export function firstName(user?: Pick<User, 'firstName' | 'email'> | null): string {
  if (!user) return t.common.someone;
  return user.firstName?.trim() || user.email.split('@')[0];
}
