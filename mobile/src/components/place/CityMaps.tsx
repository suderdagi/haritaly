import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, screenPadding, shadow, space } from '@/src/theme';
import { categoryIcon } from '@/src/lib/categories';
import { CityGroup } from '@/src/lib/cities';
import { Place } from '@/src/types';
import { t } from '@/src/i18n';
import { AppText } from '../ui/AppText';
import { PressableScale } from '../ui/PressableScale';

const CARD_WIDTH = 152;
const THUMB_HEIGHT = 92;
const DOT = 20;
const MAX_DOTS = 6;

/**
 * Where each place sits in a card's little map: its real position in the city, zoomed so the places fill
 * the card but keep their shape (north up, one scale both ways). A single place sits in the middle.
 */
function dotPositions(places: Place[]): { x: number; y: number }[] {
  const shown = places.slice(0, MAX_DOTS);
  const midLatitude = shown.reduce((sum, p) => sum + p.latitude, 0) / shown.length;
  // A degree of longitude gets shorter away from the equator
  const squeeze = Math.cos((midLatitude * Math.PI) / 180);
  const xs = shown.map((p) => p.longitude * squeeze);
  const ys = shown.map((p) => -p.latitude);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(
    (CARD_WIDTH - 2 * DOT) / Math.max(maxX - minX, 1e-9),
    (THUMB_HEIGHT - 2 * DOT) / Math.max(maxY - minY, 1e-9)
  );
  return shown.map((_, i) => ({
    x: CARD_WIDTH / 2 + (xs[i] - (minX + maxX) / 2) * scale,
    y: THUMB_HEIGHT / 2 + (ys[i] - (minY + maxY) / 2) * scale,
  }));
}

/**
 * One city: a little illustrated map with a dot per place, the city's name and how many places.
 * A link icon by the name marks a map you shared, so you see at a glance which ones anyone with the link
 * can open. It sits outside the little map, where it can never cover a place.
 */
function CityCard({
  group,
  mine,
  shared,
  onPress,
}: {
  group: CityGroup;
  mine: boolean;
  shared: boolean;
  onPress: () => void;
}) {
  const positions = dotPositions(group.places);
  const label = t.cityMaps.cardLabel(group.city, group.places.length);
  return (
    <PressableScale
      onPress={onPress}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={shared ? `${label}, ${t.cityMaps.sharedLabel}` : label}
    >
      <View style={[styles.thumb, { backgroundColor: mine ? colors.accentSoft : colors.socialSoft }]}>
        <Image source={require('../../../assets/map-texture.png')} style={styles.texture} resizeMode="cover" />
        {positions.map((pos, i) => (
          <View
            key={group.places[i].id}
            style={[styles.dot, mine ? styles.dotMine : styles.dotFriend, { left: pos.x - DOT / 2, top: pos.y - DOT / 2 }]}
          >
            <Ionicons
              name={categoryIcon(group.places[i].category)}
              size={11}
              color={mine ? colors.textInverse : colors.markerFriend}
            />
          </View>
        ))}
      </View>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <AppText variant="headline" numberOfLines={1} style={styles.city}>
            {group.city}
          </AppText>
          {shared && <Ionicons name="link" size={16} color={colors.accent} />}
        </View>
        <AppText variant="footnote" tone="secondary" numberOfLines={1}>
          {t.format.places(group.places.length)}
        </AppText>
      </View>
    </PressableScale>
  );
}

/**
 * A person's city maps in a row: İstanbul, Ankara, Paris. Built from the cities of their places,
 * the city with the most places first. Yours are eucalyptus, friends' lavender, as on the map.
 */
export function CityMaps({
  cities,
  mine,
  shared,
  onOpen,
}: {
  cities: CityGroup[];
  mine: boolean;
  /** The cities you shared as a link */
  shared?: ReadonlySet<string>;
  onOpen: (city: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      // The row runs to the screen edges; cards line up with the rest of the content
      style={styles.bleed}
    >
      {cities.map((group) => (
        <CityCard
          key={group.city}
          group={group}
          mine={mine}
          shared={shared?.has(group.city) ?? false}
          onPress={() => onOpen(group.city)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -screenPadding,
  },
  row: {
    gap: space.sm,
    paddingHorizontal: screenPadding,
    paddingTop: space.xs,
    paddingBottom: space.md,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  thumb: {
    height: THUMB_HEIGHT,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  texture: {
    ...StyleSheet.absoluteFillObject,
    width: undefined,
    height: undefined,
  },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadow.marker,
  },
  dotMine: {
    backgroundColor: colors.markerMine,
    borderWidth: 1.5,
    borderColor: colors.markerRing,
  },
  dotFriend: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.markerFriend,
  },
  text: {
    paddingHorizontal: space.sm,
    paddingTop: space.xs,
    paddingBottom: space.sm,
    gap: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  city: {
    flexShrink: 1,
  },
});
