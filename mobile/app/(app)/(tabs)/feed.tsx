import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useScrollToTop } from '@react-navigation/native';
import { colors, radius, screenPadding, shadow, space } from '@/src/theme';
import { followsAPI } from '@/src/api/follows';
import { useFeed } from '@/src/hooks/useFeed';
import { useFavorites } from '@/src/hooks/useFavorites';
import { FeedGroup, groupFeed } from '@/src/lib/feed';
import {
  AppText,
  Button,
  EmptyState,
  LargeTitle,
  ScreenHeader,
  Skeleton,
  SkeletonRow,
  useScrollTitle,
} from '@/src/components/ui';
import { FeedCard } from '@/src/components/place/FeedCard';
import { t } from '@/src/i18n';

/** Placeholder in the shape of a feed card while the first page loads. */
function SkeletonCard() {
  return (
    <View style={[styles.cardRow, styles.skeleton]}>
      <View style={styles.skeletonCard}>
        <SkeletonRow avatar={36} />
        <View style={styles.skeletonBody}>
          <Skeleton width="80%" height={13} />
          <Skeleton width="60%" height={13} />
        </View>
      </View>
    </View>
  );
}

/**
 * The newest places saved by the people you follow, as cards. Whenever the tab comes back into view, places saved since
 * then slide in on top; tapping the tab again scrolls back up to them.
 */
export default function FeedScreen() {
  const router = useRouter();
  const list = useRef<FlatList<FeedGroup>>(null);
  useScrollToTop(list);
  const { scrollY, onScroll } = useScrollTitle();
  const { places, hasMore, state, refreshing, loadingMore, moreFailed, refresh, pullToRefresh, loadMore } = useFeed();
  const { isFavorite, toggleFavorite, refreshFavorites } = useFavorites();
  const groups = useMemo(() => groupFeed(places), [places]);
  const [focusCount, setFocusCount] = useState(0);
  const [followsAnyone, setFollowsAnyone] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      refresh();
      refreshFavorites();
      setFocusCount((n) => n + 1);
    }, [refresh, refreshFavorites])
  );

  // An empty feed means either following nobody yet or following people who saved nothing; each gets its own message
  const empty = state === 'loaded' && places.length === 0;
  useEffect(() => {
    if (!empty) return;
    let active = true;
    followsAPI
      .lists()
      .then((lists) => active && setFollowsAnyone(lists.following.length > 0))
      .catch(() => active && setFollowsAnyone(true));
    return () => {
      active = false;
    };
  }, [empty, focusCount]);

  const emptyContent = () => {
    if (state === 'failed') {
      return <EmptyState icon="cloud-offline-outline" title={t.feed.loadError} message={t.common.pullToRetry} />;
    }
    if (state === 'loading' || followsAnyone === null) {
      return (
        <View>
          {[0, 1, 2].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </View>
      );
    }
    if (!followsAnyone) {
      return (
        <EmptyState
          icon="people-outline"
          tint="social"
          title={t.feed.noFollowingTitle}
          message={t.feed.noFollowingMessage}
          actionLabel={t.feed.findPeople}
          onAction={() => router.navigate('/people')}
        />
      );
    }
    return <EmptyState icon="map-outline" tint="social" title={t.feed.emptyTitle} message={t.feed.emptyMessage} />;
  };

  const footer = () => {
    if (loadingMore) {
      return <ActivityIndicator color={colors.textTertiary} style={styles.footer} />;
    }
    if (moreFailed && hasMore) {
      return (
        <View style={[styles.footer, styles.retry]}>
          <AppText variant="footnote" tone="secondary">
            {t.feed.loadMoreError}
          </AppText>
          <Button title={t.common.tryAgain} onPress={loadMore} variant="secondary" size="sm" />
        </View>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title={t.feed.title} scrollY={scrollY} />
      <Animated.FlatList
        ref={list}
        data={groups}
        keyExtractor={(group) => group.key}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.content}
        // New places come in above the ones on screen without moving them
        maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={colors.textTertiary} onRefresh={pullToRefresh} />
        }
        ListHeaderComponent={
          <LargeTitle title={t.feed.title} subtitle={places.length > 0 ? t.feed.subtitle : undefined} />
        }
        ListEmptyComponent={emptyContent()}
        ListFooterComponent={footer()}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item: group }) => (
          <View style={styles.cardRow}>
            <FeedCard
              group={group}
              isFavorite={isFavorite}
              onOpenPlace={(place) => router.push({ pathname: '/place-details', params: { placeId: place.id } })}
              onOpenPerson={() => router.push({ pathname: '/person', params: { userId: group.userId } })}
              onToggleFavorite={toggleFavorite}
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
  cardRow: {
    paddingHorizontal: screenPadding,
  },
  separator: {
    height: space.md,
  },
  skeleton: {
    marginBottom: space.md,
  },
  skeletonCard: {
    paddingVertical: space.xs,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  skeletonBody: {
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingBottom: space.md,
  },
  footer: {
    marginTop: space.lg,
  },
  retry: {
    alignItems: 'center',
    gap: space.sm,
  },
});
