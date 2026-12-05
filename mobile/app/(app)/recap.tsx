import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Share, StyleSheet, Text, TextStyle, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radius, screenPadding, space, type } from '@/src/theme';
import { recapAPI } from '@/src/api/recap';
import { placesAPI } from '@/src/api/places';
import { WEB_URL } from '@/src/api/client';
import { useAuth } from '@/src/store/auth';
import { groupByCity } from '@/src/lib/cities';
import { categoryLabel, IconName } from '@/src/lib/categories';
import { busiestMonth, placesPerDot } from '@/src/lib/recap';
import { Place, Recap, RecapPlace } from '@/src/types';
import { t } from '@/src/i18n';
import { AppText, Button, EmptyState, LargeTitle, ListGroup, ListRow, SectionHeader } from '@/src/components/ui';
import { CityMaps } from '@/src/components/place/CityMaps';
import { PlaceGlyph } from '@/src/components/place/PlaceGlyph';
import { MonthDots } from '@/src/components/recap/MonthDots';

/** A sentence whose numbers, written between ** in the strings, stand out in semibold */
function Emphasized({ text, style, strong }: { text: string; style: TextStyle[]; strong: TextStyle }) {
  return (
    <Text style={style}>
      {text.split('**').map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} style={strong}>
            {part}
          </Text>
        ) : (
          part
        )
      )}
    </Text>
  );
}

const dayOf = (iso: string) => new Date(iso).toLocaleDateString(t.format.dateLocale, { day: 'numeric', month: 'long' });

type Fact = { key: string; icon: IconName; tint: 'accent' | 'social' | 'favorite' | 'pick'; text: string };

/**
 * The year in review: how many places you saved and where, the rhythm of the months, what kind of places,
 * the one you went back to most and the year's favorites and follows. Opened from the profile in December
 * and January, and shared as a short text.
 */
export default function RecapScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ year?: string }>();
  const year = Number(params.year) || new Date().getFullYear();

  const [recap, setRecap] = useState<Recap | null>(null);
  // Your places, for the little city maps of the year
  const [places, setPlaces] = useState<Place[]>([]);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    let active = true;
    setFailed(false);
    Promise.all([recapAPI.get(year), placesAPI.getMyPlaces().catch(() => [] as Place[])])
      .then(([data, mine]) => {
        if (!active) return;
        setRecap(data);
        setPlaces(mine);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [year]);

  useFocusEffect(load);

  if (failed && !recap) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="cloud-offline-outline"
          title={t.recap.loadError}
          message={t.common.checkConnection}
          actionLabel={t.common.tryAgain}
          onAction={load}
        />
      </View>
    );
  }

  if (!recap || !user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.textSecondary} />
      </View>
    );
  }

  if (recap.places === 0 && recap.visits === 0) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="calendar-outline"
          tint="accent"
          title={t.recap.emptyTitle}
          message={t.recap.emptyMessage}
          actionLabel={t.recap.addPlace}
          onAction={() => router.push('/add-place')}
        />
      </View>
    );
  }

  const when = t.recap.when(year, new Date().getFullYear());
  // "All in İstanbul" only when every place of the year is known to be there
  const placesWithCity = recap.cities.reduce((sum, city) => sum + city.places, 0);
  const onlyCity = recap.cities.length === 1 && placesWithCity === recap.places ? recap.cities[0].city : null;
  const busiest = busiestMonth(recap.months);
  const perDot = placesPerDot(recap.months);
  const yearCities = groupByCity(places.filter((place) => new Date(place.createdAt).getFullYear() === year));

  const openPlace = (place: RecapPlace) => router.push({ pathname: '/place-details', params: { placeId: place.id } });

  const facts = (
    [
      recap.photos > 0 && { key: 'photos', icon: 'camera-outline', tint: 'pick', text: t.recap.photos(recap.photos) },
      recap.visits > 0 && { key: 'visits', icon: 'repeat', tint: 'accent', text: t.recap.visits(recap.visits) },
      recap.favorites > 0 && {
        key: 'favorites',
        icon: 'heart-outline',
        tint: 'favorite',
        text: t.recap.favorites(recap.favorites),
      },
      recap.favoritedByOthers > 0 && {
        key: 'favoritedByOthers',
        icon: 'heart',
        tint: 'favorite',
        text: t.recap.favoritedByOthers(recap.favoritedByOthers),
      },
      recap.newFollowers > 0 && {
        key: 'newFollowers',
        icon: 'people-outline',
        tint: 'social',
        text: t.recap.newFollowers(recap.newFollowers),
      },
      recap.newFollowing > 0 && {
        key: 'newFollowing',
        icon: 'person-add-outline',
        tint: 'social',
        text: t.recap.newFollowing(recap.newFollowing),
      },
    ] as (Fact | false)[]
  ).filter((fact): fact is Fact => !!fact);

  const share = () => {
    // A private place is never named outside the app
    const mostVisited = recap.mostVisited && !recap.mostVisited.isPrivate ? recap.mostVisited.name : null;
    const text = t.recap.shareText(year, recap.places, recap.cities.length, onlyCity, mostVisited);
    Share.share({ message: `${text}\n${WEB_URL}` }).catch(() => undefined);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LargeTitle title={t.recap.title(year)} />

      <Emphasized
        text={recap.places > 0 ? t.recap.saved(when, recap.places, recap.cities.length, onlyCity) : t.recap.savedNothing(when)}
        style={[type.title1, styles.lead]}
        strong={styles.leadNumber}
      />

      {busiest !== null && (
        <View style={styles.months}>
          <MonthDots months={recap.months} busiest={busiest} />
          <Emphasized
            text={t.recap.busiest(t.recap.months[busiest], recap.months[busiest])}
            style={[type.callout, styles.monthsCaption]}
            strong={styles.number}
          />
          {perDot > 1 && (
            <AppText variant="footnote" tone="tertiary">
              {t.recap.perDot(perDot)}
            </AppText>
          )}
        </View>
      )}

      {yearCities.length > 0 && (
        <View style={styles.block}>
          <SectionHeader title={t.recap.cities} detail={String(yearCities.length)} />
          <CityMaps
            cities={yearCities}
            mine
            onOpen={(city) => router.push({ pathname: '/city-map', params: { userId: user.id, city } })}
          />
        </View>
      )}

      {recap.categories.length > 0 && (
        <View style={styles.block}>
          <SectionHeader title={t.recap.categories} />
          <View style={styles.categories}>
            {recap.categories.slice(0, 4).map(({ category, places: count }) => (
              <View key={category} style={styles.category} accessible accessibilityLabel={`${categoryLabel(category)}, ${count}`}>
                <PlaceGlyph category={category} owner="mine" size={28} />
                <AppText variant="subheadMedium">{categoryLabel(category)}</AppText>
                <AppText variant="subhead" tone="secondary">
                  {count}
                </AppText>
              </View>
            ))}
          </View>
        </View>
      )}

      {(recap.mostVisited || recap.firstPlace) && (
        <View style={styles.block}>
          <SectionHeader title={t.recap.places} />
          <ListGroup separatorInset={64}>
            {recap.mostVisited && (
              <ListRow
                leading={<PlaceGlyph category={recap.mostVisited.category} owner="mine" size={36} />}
                title={recap.mostVisited.name}
                subtitle={t.recap.mostVisited(recap.mostVisited.visits)}
                onPress={() => recap.mostVisited && openPlace(recap.mostVisited)}
              />
            )}
            {recap.firstPlace && (
              <ListRow
                leading={<PlaceGlyph category={recap.firstPlace.category} owner="mine" size={36} />}
                title={recap.firstPlace.name}
                subtitle={t.recap.firstPlace(dayOf(recap.firstPlace.savedAt))}
                onPress={() => recap.firstPlace && openPlace(recap.firstPlace)}
              />
            )}
          </ListGroup>
        </View>
      )}

      {facts.length > 0 && (
        <View style={styles.block}>
          <SectionHeader title={t.recap.overTheYear} />
          <ListGroup>
            {facts.map((fact) => (
              <ListRow key={fact.key} icon={fact.icon} tint={fact.tint} title={fact.text} chevron={false} />
            ))}
          </ListGroup>
        </View>
      )}

      {recap.places > 0 && (
        <Button title={t.recap.share} icon="share-outline" onPress={share} style={styles.share} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: space.xxxl,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: screenPadding,
    backgroundColor: colors.background,
  },
  // The opening sentence: large but regular, so its numbers can stand out
  lead: {
    fontWeight: '400',
    color: colors.text,
    paddingHorizontal: screenPadding,
  },
  leadNumber: {
    fontWeight: '600',
    color: colors.accent,
  },
  number: {
    fontWeight: '600',
    color: colors.text,
  },
  months: {
    marginTop: space.xl,
    marginHorizontal: screenPadding,
    padding: space.md,
    paddingTop: space.lg,
    gap: space.sm,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  monthsCaption: {
    marginTop: space.xs,
    color: colors.textSecondary,
  },
  block: {
    marginTop: space.xl,
    paddingHorizontal: screenPadding,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  share: {
    marginTop: space.xxl,
    marginHorizontal: screenPadding,
  },
});
