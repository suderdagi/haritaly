import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space } from '@/src/theme';
import { firstName, formatDate } from '@/src/lib/format';
import { displayName, Place } from '@/src/types';
import { AppText } from '../ui/AppText';
import { Avatar } from '../ui/Avatar';
import { PressableScale } from '../ui/PressableScale';
import { PickChips } from './PickChips';
import { t } from '@/src/i18n';

/**
 * Who recommends a place, in their own words: their face, their note and what to order. There is no star
 * rating; saving a place is the recommendation. Friends' picks are tinted lavender, your own eucalyptus.
 */
export function RecommendationCard({
  place,
  isMine,
  onPressPerson,
  size = 'large',
  footer,
}: {
  place: Place;
  isMine: boolean;
  onPressPerson?: () => void;
  size?: 'large' | 'compact';
  /** Below a hairline at the bottom of the card, such as how often they went back */
  footer?: React.ReactNode;
}) {
  const large = size === 'large';
  const person = place.user;
  const title = isMine ? t.recommendation.yourPick : t.format.pickOf(firstName(person));
  const date = formatDate(place.createdAt);
  const tint = isMine ? styles.mine : styles.friend;

  return (
    <View style={[styles.card, tint, !large && styles.compactCard]}>
      <PressableScale
        onPress={onPressPerson}
        disabled={!onPressPerson}
        scaleTo={0.98}
        style={styles.head}
        accessibilityRole={onPressPerson ? 'button' : undefined}
        accessibilityLabel={`${title}${person && !isMine ? `, ${displayName(person)}` : ''}`}
        accessibilityHint={onPressPerson ? t.recommendation.opensProfile : undefined}
      >
        {person && <Avatar user={person} size={large ? 44 : 34} ring />}
        <View style={styles.headText}>
          <AppText variant={large ? 'title3' : 'headline'} tone={isMine ? 'accent' : 'social'} numberOfLines={2}>
            {title}
          </AppText>
          <AppText variant="footnote" tone="secondary" numberOfLines={2}>
            {[!isMine && person ? displayName(person) : null, date && (isMine ? t.recommendation.saved(date) : t.recommendation.recommended(date))]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
        {onPressPerson && <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />}
      </PressableScale>

      {place.notes ? (
        <AppText
          variant={large ? 'body' : 'callout'}
          style={[styles.note, large && styles.noteLarge]}
          numberOfLines={large ? undefined : 3}
        >
          “{place.notes}”
        </AppText>
      ) : null}

      <PickChips place={place} onTint style={styles.picks} />
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    padding: space.md,
  },
  compactCard: {
    padding: space.sm + 2,
  },
  friend: {
    backgroundColor: colors.socialSoft,
  },
  mine: {
    backgroundColor: colors.accentSoft,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  headText: {
    flex: 1,
    gap: 1,
  },
  note: {
    marginTop: space.sm,
    color: colors.text,
  },
  noteLarge: {
    fontSize: 17,
    lineHeight: 25,
  },
  picks: {
    marginTop: space.sm,
  },
  footer: {
    marginTop: space.md,
    paddingTop: space.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(41, 45, 43, 0.12)',
  },
});
