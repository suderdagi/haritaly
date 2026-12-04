import { genitive } from './turkish';
import type { MapLanguage } from './shared-maps';

/** The texts of a shared map's web page and link preview, in the language of the person who shared it. */

const CATEGORIES = {
  en: {
    Restaurant: 'Restaurant',
    Cafe: 'Café',
    Bar: 'Bar',
    Park: 'Park',
    Museum: 'Museum',
    Shop: 'Shop',
    Hotel: 'Hotel',
    Attraction: 'Attraction',
    Other: 'Place',
  },
  tr: {
    Restaurant: 'Restoran',
    Cafe: 'Kafe',
    Bar: 'Bar',
    Park: 'Park',
    Museum: 'Müze',
    Shop: 'Mağaza',
    Hotel: 'Otel',
    Attraction: 'Gezilecek yer',
    Other: 'Yer',
  },
} as const;

const possessive = (name: string) => (name.endsWith('s') ? `${name}’` : `${name}’s`);

export const shareTexts = {
  en: {
    title: (name: string | null, city: string) => (name ? `${possessive(name)} ${city} map` : `A ${city} map`),
    places: (n: number) => (n === 1 ? '1 place' : `${n} places`),
    lovedPlaces: (n: number) => (n === 1 ? '1 loved place' : `${n} loved places`),
    // "Kronotrop, Moda Sahili and 10 more places on Haritaly"
    description: (names: string[], total: number) => {
      if (total === 0) return 'A city map on Haritaly.';
      const shown = names.slice(0, 2).join(', ');
      const more = total - Math.min(names.length, 2);
      return `${shown}${more > 0 ? ` and ${more} more ${more === 1 ? 'place' : 'places'}` : ''} on Haritaly.`;
    },
    mapLabel: (city: string) => `Map of ${city} with the places numbered`,
    openInMaps: 'Open in Maps',
    dish: 'Favorite dish',
    drink: 'Favorite drink',
    emptyTitle: 'No places here right now',
    emptyBody: 'The places in this city may have been deleted or made private.',
    ctaTitle: 'Save the places you love',
    ctaBody: 'Haritaly has no ratings and no bad reviews, only the places people love and the picks of people you trust.',
    ctaLearnMore: 'Discover Haritaly',
    ctaAppStore: 'Download on the App Store',
    report: 'Report this map',
    privacy: 'Privacy',
    otherLanguage: { code: 'tr', label: 'Türkçe' },
    goneTitle: 'This map isn’t shared anymore',
    goneBody: 'Its owner stopped sharing it, or the link is mistyped.',
    category: CATEGORIES.en,
  },
  tr: {
    title: (name: string | null, city: string) => (name ? `${genitive(name)} ${city} haritası` : `${city} haritası`),
    places: (n: number) => `${n} yer`,
    lovedPlaces: (n: number) => `${n} sevilen yer`,
    // "Kronotrop, Moda Sahili ve 10 yer daha, Haritaly’de"
    description: (names: string[], total: number) => {
      if (total === 0) return 'Haritaly’de bir şehir haritası.';
      const shown = names.slice(0, 2).join(', ');
      const more = total - Math.min(names.length, 2);
      return `${shown}${more > 0 ? ` ve ${more} yer daha` : ''}, Haritaly’de.`;
    },
    mapLabel: (city: string) => `${city} haritası, yerler numaralı`,
    openInMaps: 'Haritada aç',
    dish: 'Favori yemek',
    drink: 'Favori içecek',
    emptyTitle: 'Bu haritada şu an yer yok',
    emptyBody: 'Buradaki yerler silinmiş ya da gizlenmiş olabilir.',
    ctaTitle: 'Sevdiğin yerleri sen de kaydet',
    ctaBody: 'Haritaly’de puan ya da kötü yorum yok; sadece sevilen yerler ve güvendiğin insanların önerileri var.',
    ctaLearnMore: 'Haritaly’yi tanı',
    ctaAppStore: 'App Store’dan indir',
    report: 'Bu haritayı bildir',
    privacy: 'Gizlilik',
    otherLanguage: { code: 'en', label: 'English' },
    goneTitle: 'Bu harita artık paylaşılmıyor',
    goneBody: 'Sahibi paylaşmayı durdurmuş ya da bağlantı yanlış yazılmış olabilir.',
    category: CATEGORIES.tr,
  },
} satisfies Record<MapLanguage, unknown>;

export type ShareTexts = (typeof shareTexts)['en'];

/** A name as people read it: case, accents and every kind of i ignored, so "Istanbul" is "İstanbul". */
const fold = (name: string) =>
  name.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

/**
 * "Cihangir" from "Firuzağa, Cihangir": the last part of an address. Addresses from the phone's geocoder
 * can end with the city ("Moda Cd. 12, Kadıköy, İstanbul"); then the district is the part before it.
 * With only a street or a name before the city, there is no district to show.
 */
export function districtOf(address: string | null, city: string): string | null {
  const parts = address?.split(',').map((part) => part.trim()).filter(Boolean) ?? [];
  const last = parts.pop();
  if (!last) return null;
  if (fold(last) !== fold(city)) return last;
  return parts.length >= 2 ? parts[parts.length - 1] : null;
}

/** A link that opens the place in Apple Maps on Apple devices and in Google Maps everywhere else. */
export function mapsLink(place: { name: string; latitude: number; longitude: number }, userAgent: string) {
  const ll = `${place.latitude},${place.longitude}`;
  return /iPhone|iPad|Macintosh/.test(userAgent)
    ? `https://maps.apple.com/?q=${encodeURIComponent(place.name)}&ll=${ll}`
    : `https://www.google.com/maps/search/?api=1&query=${ll}`;
}
