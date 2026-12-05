import React, { useCallback, useState } from 'react';
import { Alert, Animated, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { colors, radius, screenPadding, space } from '@/src/theme';
import { useAuth } from '@/src/store/auth';
import { useUserLocation } from '@/src/store/location';
import { usersAPI } from '@/src/api/users';
import { placesAPI } from '@/src/api/places';
import { sharedMapsAPI } from '@/src/api/sharedMaps';
import { recapAPI } from '@/src/api/recap';
import { openWebPage } from '@/src/utils/openWebPage';
import { displayName, Place, Recap } from '@/src/types';
import { groupByCity } from '@/src/lib/cities';
import { recapYearFor } from '@/src/lib/recap';
import { CityMaps } from '@/src/components/place/CityMaps';
import { RecapCard } from '@/src/components/recap/RecapCard';
import {
  AppText,
  Avatar,
  Button,
  LargeTitle,
  ListGroup,
  ListRow,
  PressableScale,
  ScreenHeader,
  SectionHeader,
  useScrollTitle,
} from '@/src/components/ui';
import { DeleteAccountModal } from '@/src/components/DeleteAccountModal/DeleteAccountModal';
import { t } from '@/src/i18n';

interface Stats {
  places: number | null;
  followers: number | null;
  following: number | null;
  favorites: number | null;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { status: locationStatus } = useUserLocation();
  const { scrollY, onScroll } = useScrollTitle();
  const [stats, setStats] = useState<Stats>({ places: null, followers: null, following: null, favorites: null });
  const [myPlaces, setMyPlaces] = useState<Place[]>([]);
  const [sharedCities, setSharedCities] = useState<ReadonlySet<string>>(new Set());
  // The year in review, through December and January
  const [recap, setRecap] = useState<Recap | null>(null);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([usersAPI.getProfile().catch(() => null), placesAPI.getFavorites().catch(() => null)]).then(
        ([profile, favorites]) =>
          active &&
          setStats({
            places: profile?._count?.places ?? null,
            followers: profile?._count?.followers ?? null,
            following: profile?._count?.following ?? null,
            favorites: favorites?.length ?? null,
          })
      );
      placesAPI
        .getMyPlaces()
        .then((list) => active && setMyPlaces(list))
        .catch(() => undefined);
      sharedMapsAPI
        .list()
        .then((maps) => active && setSharedCities(new Set(maps.map((map) => map.city))))
        .catch(() => undefined);
      const recapYear = recapYearFor(new Date());
      if (recapYear !== null) {
        recapAPI
          .get(recapYear)
          .then((data) => active && setRecap(data))
          .catch(() => undefined);
      }
      return () => {
        active = false;
      };
    }, [])
  );

  const logOut = () => {
    Alert.alert(t.profile.logOutTitle, undefined, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.profile.logOut,
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const accountDeleted = async () => {
    setShowDeleteAccount(false);
    await signOut();
    router.replace('/(auth)/login');
    Alert.alert(t.common.accountDeleted, t.common.accountDeletedMessage);
  };

  if (!user) return null;

  const locationValue = locationStatus === 'granted' ? 'on' : locationStatus === 'denied' ? 'off' : 'notSet';
  const cities = groupByCity(myPlaces);

  return (
    <View style={styles.container}>
      <ScreenHeader title={t.profile.title} scrollY={scrollY} />
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={styles.content}>
        <LargeTitle title={t.profile.title} />

        {/* Who you are */}
        <View style={styles.identity}>
          <Avatar user={user} size={84} />
          <View style={styles.identityText}>
            <AppText variant="title2" numberOfLines={2}>
              {displayName(user)}
            </AppText>
            <AppText variant="subhead" tone="secondary" numberOfLines={1}>
              @{user.username}
            </AppText>
          </View>
        </View>
        {user.bio ? (
          <AppText variant="callout" style={styles.bio}>
            {user.bio}
          </AppText>
        ) : (
          <PressableScale onPress={() => router.push('/edit-profile')} style={styles.bioPrompt} accessibilityRole="button">
            <AppText variant="callout" tone="accent">
              {t.profile.addBio}
            </AppText>
          </PressableScale>
        )}

        <View style={styles.stats}>
          <Stat value={stats.places} label={t.profile.statPlaces} onPress={() => router.navigate('/map')} />
          <View style={styles.statDivider} />
          <Stat
            value={stats.followers}
            label={t.profile.statFollowers}
            onPress={() => router.navigate({ pathname: '/people', params: { list: 'followers', at: String(Date.now()) } })}
          />
          <View style={styles.statDivider} />
          <Stat
            value={stats.following}
            label={t.profile.statFollowing}
            onPress={() => router.navigate({ pathname: '/people', params: { list: 'following', at: String(Date.now()) } })}
          />
          <View style={styles.statDivider} />
          <Stat value={stats.favorites} label={t.profile.statFavorites} onPress={() => router.navigate('/favorites')} />
        </View>

        <Button
          title={t.profile.editProfile}
          icon="create-outline"
          variant="secondary"
          size="md"
          onPress={() => router.push('/edit-profile')}
          style={styles.edit}
        />

        {recap && (recap.places > 0 || recap.visits > 0) && (
          <RecapCard
            recap={recap}
            onPress={() => router.push({ pathname: '/recap', params: { year: recap.year } })}
            style={styles.recap}
          />
        )}

        {cities.length > 0 && (
          <View style={styles.block}>
            <SectionHeader title={t.cityMaps.yours} />
            <CityMaps
              cities={cities}
              mine
              shared={sharedCities}
              onOpen={(city) => router.push({ pathname: '/city-map', params: { userId: user.id, city } })}
            />
          </View>
        )}

        <View style={styles.block}>
          <SectionHeader title={t.profile.privacySafety} />
          <ListGroup>
            <ListRow
              icon="shield-half-outline"
              tint="accent"
              title={t.profile.privacyVisibility}
              subtitle={t.profile.privacySubtitle(locationValue)}
              onPress={() => router.push('/privacy')}
            />
            <ListRow icon="ban-outline" title={t.common.blockedPeople} onPress={() => router.push('/blocked-users')} />
          </ListGroup>
        </View>

        <View style={styles.block}>
          <SectionHeader title={t.profile.helpLegal} />
          <ListGroup>
            <ListRow icon="help-buoy-outline" title={t.profile.helpSupport} onPress={() => openWebPage('/support')} />
            <ListRow icon="shield-checkmark-outline" title={t.common.privacyPolicy} onPress={() => openWebPage('/privacy')} />
            <ListRow icon="document-text-outline" title={t.common.termsOfUse} onPress={() => openWebPage('/terms')} />
          </ListGroup>
        </View>

        <View style={styles.block}>
          <ListGroup>
            <ListRow icon="log-out-outline" title={t.profile.logOut} onPress={logOut} chevron={false} />
            <ListRow
              icon="trash-outline"
              title={t.common.deleteAccount}
              destructive
              onPress={() => setShowDeleteAccount(true)}
              chevron={false}
            />
          </ListGroup>
          <AppText variant="footnote" tone="tertiary" style={styles.footnote}>
            {t.profile.deleteNote}
          </AppText>
        </View>

        <AppText variant="caption" tone="tertiary" align="center" style={styles.version}>
          Haritaly {Constants.expoConfig?.version ?? ''}
        </AppText>
      </Animated.ScrollView>

      <DeleteAccountModal
        visible={showDeleteAccount}
        onClose={() => setShowDeleteAccount(false)}
        onDeleted={accountDeleted}
      />
    </View>
  );
}

function Stat({ value, label, onPress }: { value: number | null; label: string; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      style={styles.stat}
      accessibilityRole="button"
      accessibilityLabel={t.profile.statLabel(value, label)}
    >
      <AppText variant="title2">{value ?? '–'}</AppText>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
    </PressableScale>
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
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: screenPadding,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  bio: {
    marginTop: space.md,
    paddingHorizontal: screenPadding,
  },
  bioPrompt: {
    marginTop: space.md,
    marginHorizontal: screenPadding,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.lg,
    marginHorizontal: screenPadding,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.xxs,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
    backgroundColor: colors.hairline,
  },
  edit: {
    marginTop: space.sm,
    marginHorizontal: screenPadding,
  },
  recap: {
    marginTop: space.xl,
    marginHorizontal: screenPadding,
  },
  block: {
    marginTop: space.xl,
    paddingHorizontal: screenPadding,
  },
  footnote: {
    marginTop: space.sm,
    marginHorizontal: space.xxs,
  },
  version: {
    marginTop: space.xl,
  },
});
