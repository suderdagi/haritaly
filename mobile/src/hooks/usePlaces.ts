import { useCallback, useMemo, useRef, useState } from 'react';
import { Place } from '@/src/types';
import { placesAPI } from '@/src/api/places';
import { useFavorites } from './useFavorites';

/** The places the map shows: your own, your friends' in the visible area, and which ones are favorites. */
export const usePlaces = () => {
  const [myPlaces, setMyPlaces] = useState<Place[]>([]);
  const [friendPlaces, setFriendPlaces] = useState<Place[]>([]);
  const { isFavorite, toggleFavorite, refreshFavorites } = useFavorites();
  const [loadingMine, setLoadingMine] = useState(false);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const refreshMine = useCallback(async () => {
    setLoadingMine(true);
    try {
      setMyPlaces(await placesAPI.getMyPlaces());
    } catch {
      // Keep showing the last places that loaded
    } finally {
      setLoadingMine(false);
      setLoadedOnce(true);
    }
  }, []);

  const latestNearbyRequest = useRef(0);

  /** Friends' places within `radius` meters of a point. */
  const fetchFriendsNear = useCallback(async (latitude: number, longitude: number, radius: number) => {
    const requestId = ++latestNearbyRequest.current;
    setLoadingFriends(true);
    try {
      const places = await placesAPI.getNearbyPlaces(latitude, longitude, radius);
      // When the map moves quickly, an older and slower response must not replace a newer one
      if (requestId === latestNearbyRequest.current) setFriendPlaces(places);
    } catch {
      // Keep showing the last places that loaded
    } finally {
      if (requestId === latestNearbyRequest.current) setLoadingFriends(false);
    }
  }, []);

  const allPlaces = useMemo(() => {
    const byId = new Map<number, Place>();
    for (const place of [...myPlaces, ...friendPlaces]) byId.set(place.id, place);
    return [...byId.values()];
  }, [myPlaces, friendPlaces]);

  return {
    myPlaces,
    allPlaces,
    isFavorite,
    toggleFavorite,
    loading: loadingMine || loadingFriends,
    loadedOnce,
    refreshMine,
    refreshFavorites,
    fetchFriendsNear,
  };
};
