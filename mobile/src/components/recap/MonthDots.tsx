import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, palette, space } from '@/src/theme';
import { placesPerDot } from '@/src/lib/recap';
import { t } from '@/src/i18n';
import { AppText } from '../ui/AppText';

const SIZES = {
  // On the year in review: a dot per place up to twelve a month, the month's initial under it
  regular: { dot: 10, gap: 4, maxDots: 12, minRows: 4, color: palette.sage },
  // On the profile card: the same year in a thumbnail, on a sage tile, so its dots are a shade darker
  compact: { dot: 5, gap: 3, maxDots: 4, minRows: 4, color: palette.eucalyptus },
};

/**
 * The year as twelve columns of dots, January first: a dot for each place saved that month, the way a
 * place is a dot on the city maps. In a full year a dot stands for a few places. The busiest month is
 * eucalyptus; a month with nothing in it keeps a short dash, so the year still reads as twelve months.
 */
export function MonthDots({
  months,
  busiest,
  size = 'regular',
}: {
  months: number[];
  busiest: number | null;
  size?: keyof typeof SIZES;
}) {
  const { dot, gap, maxDots, minRows, color: quiet } = SIZES[size];
  const perDot = placesPerDot(months, maxDots);
  const rows = Math.max(minRows, ...months.map((count) => Math.ceil(count / perDot)));
  const label = t.recap.monthsLabel(
    months.flatMap((count, month) => (count > 0 ? [`${t.recap.months[month]} ${count}`] : []))
  );

  return (
    <View
      style={[styles.row, size === 'compact' && { gap }]}
      accessible={size === 'regular'}
      accessibilityLabel={size === 'regular' ? label : undefined}
      importantForAccessibility={size === 'regular' ? 'yes' : 'no-hide-descendants'}
    >
      {months.map((count, month) => {
        const dots = Math.ceil(count / perDot);
        const color = month === busiest ? colors.accent : quiet;
        return (
          <View key={month} style={size === 'regular' ? styles.column : undefined}>
            <View style={[styles.stack, { height: rows * (dot + gap) - gap, gap }]}>
              {dots === 0 ? (
                <View style={[styles.dash, { width: dot }]} />
              ) : (
                Array.from({ length: dots }, (_, i) => (
                  <View key={i} style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: color }} />
                ))
              )}
            </View>
            {size === 'regular' && (
              <AppText
                variant="caption"
                tone={month === busiest ? 'accent' : 'tertiary'}
                align="center"
                style={styles.initial}
              >
                {t.recap.monthInitials[month]}
              </AppText>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  // Dots pile up from the bottom
  stack: {
    flexDirection: 'column-reverse',
    alignItems: 'center',
  },
  dash: {
    height: 2,
    borderRadius: 1,
    backgroundColor: palette.stoneDeep,
  },
  initial: {
    marginTop: space.xs,
  },
});
