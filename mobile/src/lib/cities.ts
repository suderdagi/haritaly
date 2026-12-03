import type { LocationGeocodedAddress } from 'expo-location';
import { language } from '@/src/i18n';
import { Place } from '@/src/types';

/** Turkey's 81 provinces. In Turkey a place belongs to its province: Kadıköy is in İstanbul. */
export const TURKISH_PROVINCES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin',
  'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa',
  'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum',
  'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkâri', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir',
  'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli',
  'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir',
  'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Şanlıurfa', 'Siirt', 'Sinop', 'Sivas', 'Şırnak',
  'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak',
];

// Older or everyday names a geocoder may use for a province
const ALIASES: Record<string, string> = {
  afyon: 'Afyonkarahisar',
  antep: 'Gaziantep',
  icel: 'Mersin',
  maras: 'Kahramanmaraş',
  urfa: 'Şanlıurfa',
};

/**
 * A name reduced to plain letters, so "İstanbul", "Istanbul" and "istanbul" match, and "Elazığ"
 * matches "Elazig". Turkish capitals are lowered by hand first: "I".toLowerCase() is "i", not "ı".
 */
export function foldName(name: string): string {
  return name
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/g, '');
}

const PROVINCES = new Map<string, string>([
  ...TURKISH_PROVINCES.map((p): [string, string] => [foldName(p), p]),
  ...Object.entries(ALIASES),
]);

/** "İstanbul" for "Istanbul", "İstanbul Province" or "istanbul"; null when it is not a province. */
export function turkishProvince(name?: string | null): string | null {
  if (!name) return null;
  // "İli" is spelled out: a case-insensitive "ili" does not match the dotted capital İ
  return PROVINCES.get(foldName(name.replace(/\s+(province|ili|İli)$/i, ''))) ?? null;
}

type GeocodedCity = Pick<LocationGeocodedAddress, 'city' | 'region' | 'subregion' | 'isoCountryCode'>;

/**
 * The city Haritaly files a place under, from what the phone's geocoder says about it.
 * In Turkey that is the province, which iOS gives as the region ("Kadıköy" is in "İstanbul");
 * elsewhere it is the city itself ("Paris", "Cupertino").
 */
export function cityFromAddress(address: GeocodedCity): string | null {
  if (address.isoCountryCode === 'TR') {
    const province = [address.region, address.subregion, address.city].map(turkishProvince).find(Boolean);
    if (province) return province;
  }
  const name = (address.city || address.region || address.subregion)?.trim();
  return name ? name.slice(0, 80) : null;
}

export interface CityGroup {
  city: string;
  places: Place[];
}

/** A person's places by city, the city with the most places first. Places without a city are left out. */
export function groupByCity(places: Place[]): CityGroup[] {
  const groups = new Map<string, Place[]>();
  for (const place of places) {
    if (!place.city) continue;
    const list = groups.get(place.city) ?? [];
    list.push(place);
    groups.set(place.city, list);
  }
  return [...groups]
    .map(([city, list]) => ({ city, places: list }))
    .sort((a, b) => b.places.length - a.places.length || a.city.localeCompare(b.city, language));
}
