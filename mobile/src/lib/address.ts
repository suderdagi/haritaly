import * as Location from 'expo-location';
import { Coordinates } from './geo';
import { cityFromAddress } from './cities';

export interface LocationLookup {
  /** A readable address: "Moda Caddesi 12, Kadıköy" */
  address: string | null;
  /** The city the place is filed under: "İstanbul" */
  city: string | null;
}

const NOTHING: LocationLookup = { address: null, city: null };

/**
 * What the phone's own geocoder (Apple's on iPhone) knows about a point: a readable address and the
 * city. Needs no location permission. Returns nothing when nothing is known, or on the web.
 */
export async function lookUpLocation(point: Coordinates): Promise<LocationLookup> {
  try {
    const [hit] = await Location.reverseGeocodeAsync(point);
    if (!hit) return NOTHING;
    const street = [hit.street, hit.streetNumber].filter(Boolean).join(' ');
    const parts = [hit.name && hit.name !== street ? hit.name : null, street || null, hit.district, hit.city];
    // Drop empty and repeated parts ("Beyoğlu, Beyoğlu")
    const unique = parts.filter((p, i): p is string => !!p && parts.indexOf(p) === i);
    return { address: unique.slice(0, 3).join(', ') || null, city: cityFromAddress(hit) };
  } catch {
    return NOTHING;
  }
}

/** Just the readable address of a point. */
export async function describeLocation(point: Coordinates): Promise<string | null> {
  return (await lookUpLocation(point)).address;
}
