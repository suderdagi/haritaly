import { useEffect } from 'react';
import { Platform } from 'react-native';
import { placesAPI } from '@/src/api/places';
import { lookUpLocation } from '@/src/lib/address';

// Apple limits how quickly an app can geocode, so older places are looked up a few at a time
const PER_LAUNCH = 20;
const PAUSE_MS = 400;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Places saved before Haritaly knew their city get one: once per launch, your own places without a
 * city are looked up with the phone's geocoder and saved, so they show up in your city maps.
 * Friends' older places are filled in the same way when they open the app.
 */
export function useCityBackfill(signedIn: boolean) {
  useEffect(() => {
    if (!signedIn || Platform.OS === 'web') return;
    let cancelled = false;

    (async () => {
      const mine = await placesAPI.getMyPlaces().catch(() => []);
      for (const place of mine.filter((p) => !p.city).slice(0, PER_LAUNCH)) {
        if (cancelled) return;
        const { city } = await lookUpLocation(place);
        if (cancelled) return;
        if (city) await placesAPI.updatePlace(place.id, { city }).catch(() => undefined);
        await pause(PAUSE_MS);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [signedIn]);
}
