import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space } from '@/src/theme';
import { busiestMonth } from '@/src/lib/recap';
import { Recap } from '@/src/types';
import { t } from '@/src/i18n';
import { AppText } from '../ui/AppText';
import { PressableScale } from '../ui/PressableScale';
import { MonthDots } from './MonthDots';

/**
 * The way into the year in review from the profile, through December and January: the year's dots in a
 * thumbnail, then how many places it held and where.
 */
export function RecapCard({ recap, onPress, style }: { recap: Recap; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const title = t.recap.card(recap.year);
  const subtitle = t.recap.cardSubtitle(recap.places, recap.cities.length);
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.card, style]}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
    >
      <View style={styles.thumb}>
        <MonthDots months={recap.months} busiest={busiestMonth(recap.months)} size="compact" />
      </View>
      <View style={styles.text}>
        <AppText variant="headline" numberOfLines={2}>
          {title}
        </AppText>
        <AppText variant="subhead" tone="secondary" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.sm,
    paddingRight: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  thumb: {
    paddingHorizontal: space.sm,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.accentSoft,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
