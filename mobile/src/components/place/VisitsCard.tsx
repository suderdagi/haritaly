import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space } from '@/src/theme';
import { placesAPI } from '@/src/api/places';
import { getErrorMessage } from '@/src/api/client';
import { firstName } from '@/src/lib/format';
import { haptics } from '@/src/lib/haptics';
import { Place } from '@/src/types';
import { AppText } from '../ui/AppText';
import { PressableScale } from '../ui/PressableScale';
import { t } from '@/src/i18n';

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** "today", "yesterday", or the date: "5 December", with the year when it isn't this one. */
function dayOf(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (startOfDay(date) === startOfDay(today)) return t.visits.today;
  if (startOfDay(date) === startOfDay(yesterday)) return t.visits.yesterday;
  return date.toLocaleDateString(t.format.dateLocale, {
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  });
}

const isToday = (iso: string) => startOfDay(new Date(iso)) === startOfDay(new Date());

/**
 * "Yine gittim": how often the owner went back to a place, and the button to say they did again. Saving the
 * place was the first time. Going back says more than any rating, so friends see it once it happened.
 * A tap on a day already counted offers to take it back, for taps made by mistake.
 */
export function VisitsCard({ place, isMine, onChange }: { place: Place; isMine: boolean; onChange: (place: Place) => void }) {
  const [busy, setBusy] = useState(false);
  const revisits = place.revisits;
  if (!revisits || (!isMine && revisits.count === 0)) return null;

  const times = revisits.count + 1;
  const wentToday = !!revisits.lastAt && isToday(revisits.lastAt);

  const run = async (action: () => Promise<Place>) => {
    setBusy(true);
    try {
      onChange(await action());
      haptics.success();
    } catch (error) {
      Alert.alert(t.visits.saveError, getErrorMessage(error, t.common.pleaseTryAgain));
    } finally {
      setBusy(false);
    }
  };

  const press = () => {
    if (!wentToday) {
      run(() => placesAPI.markVisit(place.id));
      return;
    }
    Alert.alert(t.visits.undoTitle, undefined, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.visits.undo, style: 'destructive', onPress: () => run(() => placesAPI.undoVisit(place.id)) },
    ]);
  };

  return (
    <View style={[styles.card, isMine ? styles.mine : styles.theirs]}>
      <View style={styles.icon}>
        <Ionicons name="repeat" size={18} color={isMine ? colors.accent : colors.text} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyMedium">{isMine ? t.visits.mine(times) : t.visits.theirs(firstName(place.user), times)}</AppText>
        {revisits.lastAt ? (
          <AppText variant="footnote" tone="secondary">
            {t.visits.last(dayOf(revisits.lastAt))}
          </AppText>
        ) : null}
      </View>
      {isMine && (
        <PressableScale
          onPress={press}
          disabled={busy}
          style={[styles.button, wentToday && styles.buttonDone]}
          accessibilityRole="button"
          accessibilityLabel={wentToday ? t.visits.wentToday : t.visits.wentAgain}
          accessibilityHint={wentToday ? t.visits.undoTitle : undefined}
        >
          {busy ? (
            <ActivityIndicator size="small" color={wentToday ? colors.accent : colors.textInverse} />
          ) : (
            <>
              {wentToday && <Ionicons name="checkmark" size={15} color={colors.accent} />}
              <AppText variant="subheadMedium" style={{ color: wentToday ? colors.accent : colors.textInverse }}>
                {wentToday ? t.visits.wentToday : t.visits.wentAgain}
              </AppText>
            </>
          )}
        </PressableScale>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginTop: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  mine: {
    backgroundColor: colors.surface,
  },
  theirs: {
    backgroundColor: colors.surface,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: colors.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  buttonDone: {
    backgroundColor: colors.accentSoft,
  },
});
