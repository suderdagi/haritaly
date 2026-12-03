import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import MapView from 'react-native-maps';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, screenPadding, space } from '@/src/theme';
import { usersAPI } from '@/src/api/users';
import { useAuth } from '@/src/store/auth';
import { useUserLocation } from '@/src/store/location';
import { distanceInMeters, regionForPoints } from '@/src/lib/geo';
import { groupIntoSpots } from '@/src/lib/spots';
import { Place } from '@/src/types';
import { t } from '@/src/i18n';
import { EmptyState, SectionHeader } from '@/src/components/ui';
import { SpotMarker } from '@/src/components/map/Markers';
import { PlaceRow } from '@/src/components/place/PlaceRow';

/**
 * One of someone's city maps: the places they saved in one city, on a map and in a list.
 * Opened from a city card on a profile, e.g. "Mert's Ankara map".
 */
export default function CityMapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { user } = useAuth();
  const { status: locationStatus, coords } = useUserLocation();
  const params = useLocalSearchParams<{ userId: string; city: string; name?: string }>();
  const userId = Number(params.userId);
  const city = params.city;
  const isMine = userId === user?.id;

  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      usersAPI
        .getUserPlaces(userId, city)
        .then((list) => {
          if (!active) return;
          setPlaces(list);
          setFailed(false);
        })
        .catch(() => active && setFailed(true))
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, [userId, city])
  );

  const spots = useMemo(() => groupIntoSpots(places, user?.id), [places, user?.id]);
  const region = useMemo(() => regionForPoints(places), [places]);
  const here = locationStatus === 'granted' ? coords : null;
  const title = isMine ? t.cityMaps.yourMapTitle(city) : t.cityMaps.mapTitle(params.name || '', city);
  const openPlace = (place: Place) => router.push({ pathname: '/place-details', params: { placeId: place.id } });

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title }} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.textSecondary} />
        </View>
      ) : failed || !region ? (
        <View style={styles.center}>
          <EmptyState
            icon="map-outline"
            tint={isMine ? 'accent' : 'social'}
            title={failed ? t.cityMaps.loadError : t.cityMaps.emptyTitle}
            message={failed ? t.common.checkConnection : t.cityMaps.emptyMessage}
            actionLabel={t.common.goBack}
            onAction={() => router.back()}
          />
        </View>
      ) : (
        <>
          {/* The map stays put; only the list below scrolls, so panning the map never scrolls the page */}
          <View style={[styles.map, { height: Math.round(height * 0.42) }]}>
            <MapView
              style={StyleSheet.absoluteFill}
              initialRegion={region}
              mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
              showsPointsOfInterest={false}
              showsUserLocation={locationStatus === 'granted'}
              toolbarEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              legalLabelInsets={{ top: 0, right: 0, bottom: 6, left: 14 }}
            >
              {spots.map((spot) => (
                <SpotMarker key={spot.key} spot={spot} selected={false} favorite={false} onPress={() => openPlace(spot.primary)} />
              ))}
            </MapView>
          </View>
          <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + space.xl }]}>
            <SectionHeader title={t.format.places(places.length)} />
            {places.map((place, i) => (
              <View key={place.id} style={i > 0 && styles.divided}>
                <PlaceRow
                  place={place}
                  isMine={isMine}
                  distance={here ? distanceInMeters(here, place) : null}
                  onPress={() => openPlace(place)}
                />
              </View>
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  map: {
    backgroundColor: colors.fill,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  list: {
    paddingHorizontal: screenPadding,
    paddingTop: space.lg,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
});
