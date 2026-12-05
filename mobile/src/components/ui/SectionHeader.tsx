import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, space } from '@/src/theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface SectionHeaderProps {
  title: string;
  /** A count after the title, shown in a small capsule: "Follow requests (2)". */
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** The title of a group of content, in sentence case like the titles of Apple's own apps. */
export function SectionHeader({ title, detail, actionLabel, onAction, style }: SectionHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.titleRow} accessibilityRole="header" accessible accessibilityLabel={detail ? `${title}, ${detail}` : title}>
        <AppText variant="title3" style={styles.title}>
          {title}
        </AppText>
        {detail ? (
          <View style={styles.count}>
            <AppText variant="caption" tone="secondary">
              {detail}
            </AppText>
          </View>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <PressableScale onPress={onAction} hitSlop={10} accessibilityRole="button">
          <AppText variant="subheadMedium" tone="accent">
            {actionLabel}
          </AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.sm,
    paddingHorizontal: space.xxs,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  title: {
    flexShrink: 1,
  },
  count: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
