import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, space } from '@/src/theme';
import { assetUrl } from '@/src/api/client';
import { formatTimeAgo } from '@/src/lib/format';
import { categoryLabel } from '@/src/lib/categories';
import { FeedGroup } from '@/src/lib/feed';
import { displayName, Place } from '@/src/types';
import { AppText } from '../ui/AppText';
import { Avatar } from '../ui/Avatar';
import { PressableScale } from '../ui/PressableScale';
import { FavoriteButton } from './PlaceActions';
import { PickChips } from './PickChips';
import { PlaceGlyph } from './PlaceGlyph';
import { t } from '@/src/i18n';

/** A card shows this many places at first; the rest open with "Show more". */
const SHOWN = 3;

export interface FeedCardProps {
  group: FeedGroup;
  isFavorite: (placeId: number) => boolean;
  onOpenPlace: (place: Place) => void;
  onOpenPerson: () => void;
  onToggleFavorite: (place: Place) => void;
}

/**
 * One friend's new places in the feed: who saved them and when, then each place the way a friend would
 * tell you about it, with a photo, what it is, their note and what to order. The person at the top opens
 * their profile, a place opens its details, and its heart keeps it in favorites.
 */
export function FeedCard({ group, isFavorite, onOpenPlace, onOpenPerson, onToggleFavorite }: FeedCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { user, places } = group;
  const name = user ? displayName(user) : t.common.someone;
  const when = formatTimeAgo(places[0].createdAt);
  const summary = [when, places.length > 1 && t.feed.savedPlaces(places.length)].filter(Boolean).join(' · ');
  const shown = expanded ? places : places.slice(0, SHOWN);
  const hidden = places.length - shown.length;

  return (
    <View style={styles.card}>
      <PressableScale
        onPress={onOpenPerson}
        scaleTo={0.97}
        hitSlop={6}
        style={styles.person}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${summary}`}
        accessibilityHint={t.recommendation.opensProfile}
      >
        {user && <Avatar user={user} size={36} />}
        <View style={styles.personText}>
          <AppText variant="subheadMedium" numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="footnote" tone="secondary" numberOfLines={1}>
            {summary}
          </AppText>
        </View>
      </PressableScale>

      {shown.map((place, i) => (
        <FeedPlace
          key={place.id}
          place={place}
          divided={i > 0}
          favorite={isFavorite(place.id)}
          onOpen={() => onOpenPlace(place)}
          onToggleFavorite={() => onToggleFavorite(place)}
        />
      ))}

      {hidden > 0 && (
        <PressableScale
          onPress={() => setExpanded(true)}
          scaleTo={0.98}
          style={styles.more}
          accessibilityRole="button"
          accessibilityLabel={t.feed.showMore(hidden)}
        >
          <AppText variant="subheadMedium" tone="social">
            {t.feed.showMore(hidden)}
          </AppText>
          <Ionicons name="chevron-down" size={14} color={colors.social} />
        </PressableScale>
      )}
    </View>
  );
}

/** One place on a feed card. VoiceOver reads it as one item and offers the heart as an action. */
function FeedPlace({
  place,
  divided,
  favorite,
  onOpen,
  onToggleFavorite,
}: {
  place: Place;
  divided: boolean;
  favorite: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
}) {
  // The city says where the place is in a feed that spans cities; without one, the district from the address
  const where = place.city || place.address?.split(',').map((s) => s.trim()).filter(Boolean).pop();
  const meta = [place.category && categoryLabel(place.category), where].filter(Boolean).join(' · ');
  // Going back says the most about a place, so it gets a line of its own in the color of people you follow
  const times = place.revisits && place.revisits.count > 0 ? t.feed.beenTimes(place.revisits.count + 1) : null;
  const photos = place.photos ?? [];
  const label = [place.name, meta, times, photos.length > 0 && t.feed.photoCount(photos.length), place.notes];

  return (
    <PressableScale
      onPress={onOpen}
      scaleTo={0.99}
      dimTo={0.8}
      accessibilityRole="button"
      accessibilityLabel={label.filter(Boolean).join(', ')}
      accessibilityActions={[
        { name: 'toggleFavorite', label: favorite ? t.common.removeFromFavorites : t.common.addToFavorites },
      ]}
      onAccessibilityAction={({ nativeEvent }) => nativeEvent.actionName === 'toggleFavorite' && onToggleFavorite()}
    >
      {photos.length > 0 ? (
        <View>
          <Image source={{ uri: assetUrl(photos[0].url) }} style={styles.photo} accessibilityIgnoresInvertColors />
          {photos.length > 1 && (
            <View style={styles.photoCount}>
              <Ionicons name="images" size={12} color={colors.textInverse} />
              <AppText variant="caption" tone="inverse">
                {photos.length}
              </AppText>
            </View>
          )}
        </View>
      ) : (
        divided && <View style={styles.divider} />
      )}

      <View style={styles.body}>
        <View style={styles.placeLine}>
          <PlaceGlyph category={place.category} owner="friend" size={40} />
          <View style={styles.placeText}>
            <AppText variant="title3" numberOfLines={2}>
              {place.name}
            </AppText>
            {meta ? (
              <AppText variant="footnote" tone="secondary" numberOfLines={1}>
                {meta}
              </AppText>
            ) : null}
            {times ? (
              <View style={styles.visits}>
                <Ionicons name="repeat" size={13} color={colors.social} />
                <AppText variant="footnote" tone="social">
                  {times}
                </AppText>
              </View>
            ) : null}
          </View>
          <FavoriteButton active={favorite} onPress={onToggleFavorite} size={40} />
        </View>

        {place.notes ? (
          <AppText variant="callout" numberOfLines={3} style={styles.note}>
            “{place.notes}”
          </AppText>
        ) : null}

        <PickChips place={place} style={styles.picks} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  visits: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  card: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    gap: space.sm - 2,
    paddingHorizontal: space.md,
    paddingTop: space.md - 2,
    paddingBottom: space.xxs,
  },
  personText: {
    flexShrink: 1,
  },
  photo: {
    width: '100%',
    aspectRatio: 16 / 10,
    marginTop: space.xs,
    backgroundColor: colors.fill,
  },
  photoCount: {
    position: 'absolute',
    top: space.xs + space.xs,
    right: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.xs,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(41, 45, 43, 0.55)',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: space.md,
    marginBottom: space.xxs,
    backgroundColor: colors.hairline,
  },
  body: {
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    paddingBottom: space.md,
  },
  placeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  placeText: {
    flex: 1,
    gap: 1,
  },
  note: {
    marginTop: space.sm,
  },
  picks: {
    marginTop: space.sm,
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 44,
    marginHorizontal: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
});
