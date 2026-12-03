import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space } from '@/src/theme';
import { IconName } from '@/src/lib/categories';
import { Place } from '@/src/types';
import { AppText } from '../ui/AppText';

/**
 * What to order, as champagne chips: the dish and the drink someone picked. Draws nothing when they
 * picked neither. `onTint` is for chips on a colored card, where a paper background reads better.
 */
export function PickChips({
  place,
  onTint = false,
  style,
}: {
  place: Pick<Place, 'favoriteFood' | 'favoriteDrink'>;
  onTint?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const picks = [
    place.favoriteFood ? { icon: 'restaurant-outline' as IconName, text: place.favoriteFood } : null,
    place.favoriteDrink ? { icon: 'cafe-outline' as IconName, text: place.favoriteDrink } : null,
  ].filter((p): p is { icon: IconName; text: string } => !!p);

  if (picks.length === 0) return null;

  return (
    <View style={[styles.picks, style]}>
      {picks.map((p) => (
        <View key={p.icon} style={[styles.pick, onTint ? styles.onTint : styles.onSurface]}>
          <Ionicons name={p.icon} size={14} color={colors.pick} />
          <AppText variant="subheadMedium" numberOfLines={1} style={styles.pickText}>
            {p.text}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  picks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    paddingHorizontal: space.sm - 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  onTint: {
    backgroundColor: 'rgba(253, 252, 249, 0.85)',
  },
  onSurface: {
    backgroundColor: colors.pickSoft,
  },
  pickText: {
    flexShrink: 1,
  },
});
