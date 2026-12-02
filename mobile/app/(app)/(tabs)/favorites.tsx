import React, { useCallback, useState } from 'react';
import { Animated, RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, screenPadding, space } from '@/src/theme';
import { placesAPI } from '@/src/api/places';
import { useAuth } from '@/src/store/auth';
import { useUserLocation } from '@/src/store/location';
import { distanceInMeters } from '@/src/lib/geo';
import { Place } from '@/src/types';
import { EmptyState, LargeTitle, ScreenHeader, SkeletonRow, useScrollTitle } from '@/src/components/ui';
import { PlaceRow } from '@/src/components/place/PlaceRow';
import { t } from '@/src/i18n';

export default function FavoritesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { status: locationStatus, coords } = useUserLocation();
  const { scrollY, onScroll } = useScrollTitle();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      setPlaces(await placesAPI.getFavorites());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const here = locationStatus === 'granted' ? coords : null;

  return (
    <View style={styles.container}>
      <ScreenHeader title={t.favorites.title} scrollY={scrollY} />
      <Animated.FlatList
        data={loading ? [] : places}
        keyExtractor={(item) => String(item.id)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.textTertiary}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        ListHeaderComponent={
          <LargeTitle
            title={t.favorites.title}
            subtitle={!loading && places.length > 0 ? t.favorites.subtitle(places.length) : undefined}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletons}>
              {[0, 1, 2, 3].map((i) => (
                <SkeletonRow key={i} avatar={44} />
              ))}
            </View>
          ) : error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title={t.favorites.loadError}
              message={t.favorites.loadErrorMessage}
            />
          ) : (
            <EmptyState
              icon="heart-outline"
              tint="favorite"
              title={t.favorites.emptyTitle}
              message={t.favorites.emptyMessage}
              actionLabel={t.favorites.exploreMap}
              onAction={() => router.navigate('/map')}
            />
          )
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <PlaceRow
              place={item}
              isMine={item.userId === user?.id}
              distance={here ? distanceInMeters(here, item) : null}
              onPress={() => router.push({ pathname: '/place-details', params: { placeId: item.id } })}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: space.xxxl,
    flexGrow: 1,
  },
  skeletons: {
    paddingHorizontal: space.xxs,
  },
  row: {
    paddingHorizontal: screenPadding,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
    marginLeft: screenPadding + 44 + space.sm,
    marginRight: screenPadding,
  },
});
