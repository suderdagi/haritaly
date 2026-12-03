import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { Place } from '@/src/types';
import { placesAPI } from '@/src/api/places';
import { getErrorMessage } from '@/src/api/client';
import { haptics } from '@/src/lib/haptics';
import { t } from '@/src/i18n';

/**
 * Which places are favorites, for screens that show a heart on many places at once (the map, the feed).
 * The heart changes as soon as it is tapped and goes back if the server says no.
 */
export const useFavorites = () => {
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());

  const refreshFavorites = useCallback(async () => {
    try {
      const favorites = await placesAPI.getFavorites();
      setFavoriteIds(new Set(favorites.map((p) => p.id)));
    } catch {
      // Favorites only add a heart; the screen works without them
    }
  }, []);

  const toggleFavorite = useCallback(
    async (place: Place) => {
      const next = !favoriteIds.has(place.id);
      const update = (add: boolean) =>
        setFavoriteIds((prev) => {
          const copy = new Set(prev);
          if (add) copy.add(place.id);
          else copy.delete(place.id);
          return copy;
        });

      // Optimistic, rolled back if the request fails
      update(next);
      haptics.selection();
      try {
        if (next) await placesAPI.addFavorite(place.id);
        else await placesAPI.removeFavorite(place.id);
      } catch (error) {
        update(!next);
        Alert.alert(t.common.couldNotUpdateFavorites, getErrorMessage(error, t.common.pleaseTryAgain));
      }
    },
    [favoriteIds]
  );

  const isFavorite = useCallback((placeId: number) => favoriteIds.has(placeId), [favoriteIds]);

  return { isFavorite, toggleFavorite, refreshFavorites };
};
