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

export function firstName(user?: Pick<User, 'firstName' | 'email'> | null): string {
  if (!user) return t.common.aFriend;
  return user.firstName?.trim() || user.email.split('@')[0];
}
