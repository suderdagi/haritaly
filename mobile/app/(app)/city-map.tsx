import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView from 'react-native-maps';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { colors, screenPadding, space } from '@/src/theme';
import { usersAPI } from '@/src/api/users';
import { sharedMapsAPI } from '@/src/api/sharedMaps';
import { getErrorMessage } from '@/src/api/client';
import { useAuth } from '@/src/store/auth';
import { useUserLocation } from '@/src/store/location';
import { distanceInMeters, regionForPoints } from '@/src/lib/geo';
import { groupIntoSpots } from '@/src/lib/spots';
import { haptics } from '@/src/lib/haptics';
import { chooseOption } from '@/src/utils/chooseOption';
import { Place, SharedMap } from '@/src/types';
import { language, t } from '@/src/i18n';
import { EmptyState, SectionHeader } from '@/src/components/ui';
import { SpotMarker } from '@/src/components/map/Markers';
import { PlaceRow } from '@/src/components/place/PlaceRow';

/**
 * One of someone's city maps: the places they saved in one city, on a map and in a list.
 * Opened from a city card on a profile, e.g. "Mert's Ankara map". The owner can share it as a link
 * that opens as a web page, so friends without the app can see it too.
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
  // The link to this map, if you shared it
  const [shared, setShared] = useState<SharedMap | null>(null);
  const [creatingLink, setCreatingLink] = useState(false);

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
      if (isMine) {
        sharedMapsAPI
          .list()
          .then((maps) => active && setShared(maps.find((map) => map.city === city) ?? null))
          .catch(() => undefined);
      }
      return () => {
        active = false;
      };
    }, [userId, city, isMine])
  );

  const spots = useMemo(() => groupIntoSpots(places, user?.id), [places, user?.id]);
  const region = useMemo(() => regionForPoints(places), [places]);
  const here = locationStatus === 'granted' ? coords : null;
  const title = isMine ? t.cityMaps.yourMapTitle(city) : t.cityMaps.mapTitle(params.name || '', city);
  const openPlace = (place: Place) => router.push({ pathname: '/place-details', params: { placeId: place.id } });

  // Private places never appear on the shared page, so a city with only private ones has nothing to share
  const canShare = isMine && places.some((place) => !place.isPrivate);

  const sendLink = (map: SharedMap) => {
    const text = t.cityMaps.shareText(city);
    // iOS turns the link into a preview card; Android shares text only, so the link goes at its end
    Share.share(Platform.OS === 'ios' ? { message: text, url: map.url } : { message: `${text}\n${map.url}` }).catch(
      () => undefined
    );
  };

  const createLink = async () => {
    setCreatingLink(true);
    try {
      const map = await sharedMapsAPI.share(city, language);
      setShared(map);
      haptics.success();
      sendLink(map);
    } catch (error) {
      Alert.alert(t.cityMaps.shareError, getErrorMessage(error, t.common.pleaseTryAgain));
    } finally {
      setCreatingLink(false);
    }
  };

  const stopSharing = (map: SharedMap) =>
    Alert.alert(t.cityMaps.stopTitle, t.cityMaps.stopMessage, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.cityMaps.stopSharing,
        style: 'destructive',
        onPress: () =>
          sharedMapsAPI
            .stop(map.slug)
            .then(() => setShared(null))
            .catch((error) => {
              // Already stopped, e.g. from another phone: the link is gone either way
              if (axios.isAxiosError(error) && error.response?.status === 404) setShared(null);
              else Alert.alert(t.cityMaps.stopError, getErrorMessage(error, t.common.pleaseTryAgain));
            }),
      },
    ]);

  const share = () => {
    if (shared) {
      chooseOption(
        t.cityMaps.sharedTitle(city),
        [
          { label: t.cityMaps.shareLink, onPress: () => sendLink(shared) },
          { label: t.cityMaps.stopSharing, destructive: true, onPress: () => stopSharing(shared) },
        ],
        t.cityMaps.sharedMessage
      );
      return;
    }
    // Say who will see what before the first link exists
    Alert.alert(t.cityMaps.shareTitle(city), t.cityMaps.shareMessage, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.cityMaps.createLink, onPress: createLink },
    ]);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title,
          headerRight: canShare
            ? () =>
                creatingLink ? (
                  <View style={styles.headerButton}>
                    <ActivityIndicator color={colors.textSecondary} />
                  </View>
                ) : (
                  <Pressable
                    onPress={share}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={t.cityMaps.share}
                    accessibilityHint={shared ? t.cityMaps.sharedLabel : undefined}
                    style={styles.headerButton}
                  >
                    <Ionicons name="share-outline" size={22} color={colors.text} />
                  </Pressable>
                )
            : undefined,
        }}
      />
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
  headerButton: {
    width: 32,
    height: 32,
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
