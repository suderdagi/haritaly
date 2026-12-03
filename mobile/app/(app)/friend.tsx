import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { colors, screenPadding, space } from '@/src/theme';
import { usersAPI } from '@/src/api/users';
import { friendsAPI } from '@/src/api/friends';
import { getErrorMessage } from '@/src/api/client';
import { useUserLocation } from '@/src/store/location';
import { distanceInMeters } from '@/src/lib/geo';
import { chooseOption } from '@/src/utils/chooseOption';
import { confirmBlock } from '@/src/utils/safety';
import { displayName, Place, User } from '@/src/types';
import { AppText, Avatar, EmptyState, SectionHeader } from '@/src/components/ui';
import { PlaceRow } from '@/src/components/place/PlaceRow';
import { CityMaps } from '@/src/components/place/CityMaps';
import { groupByCity } from '@/src/lib/cities';
import { t } from '@/src/i18n';

/** A friend's profile: who they are and the places they share. */
export default function FriendScreen() {
  const router = useRouter();
  const { userId: param } = useLocalSearchParams<{ userId: string }>();
  const userId = Number(param);
  const { status: locationStatus, coords } = useUserLocation();

  const [person, setPerson] = useState<User | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<'not-friends' | 'missing' | 'error' | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([usersAPI.getUser(userId), usersAPI.getUserPlaces(userId)])
        .then(([profile, shared]) => {
          if (!active) return;
          setPerson(profile);
          setPlaces(shared);
          setProblem(null);
        })
        .catch((error) => {
          if (!active) return;
          const status = axios.isAxiosError(error) ? error.response?.status : undefined;
          setProblem(status === 403 ? 'not-friends' : status === 404 ? 'missing' : 'error');
        })
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, [userId])
  );

  const showMenu = () => {
    if (!person) return;
    const name = displayName(person);
    chooseOption(name, [
      {
        label: t.friend.removeFriend,
        onPress: () =>
          Alert.alert(t.friend.removeTitle(name), t.friend.removeMessage, [
            { text: t.common.cancel, style: 'cancel' },
            {
              text: t.friend.remove,
              style: 'destructive',
              onPress: async () => {
                try {
                  await friendsAPI.remove(person.id);
                  router.back();
                } catch (error) {
                  Alert.alert(t.friend.removeError, getErrorMessage(error, t.common.pleaseTryAgain));
                }
              },
            },
          ]),
      },
      { label: t.common.block(name), destructive: true, onPress: () => confirmBlock(person, () => router.back()) },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.textSecondary} />
      </View>
    );
  }

  if (problem || !person) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon={problem === 'not-friends' ? 'lock-closed-outline' : 'person-outline'}
          tint="social"
          title={problem === 'not-friends' ? t.friend.onlyFriendsTitle : t.friend.unavailableTitle}
          message={
            problem === 'not-friends'
              ? t.friend.onlyFriendsMessage
              : problem === 'missing'
                ? t.friend.missingMessage
                : t.common.checkConnection
          }
          actionLabel={t.common.goBack}
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const here = locationStatus === 'granted' ? coords : null;
  const cities = groupByCity(places);
  const name = person.firstName || displayName(person);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={showMenu} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.friend.menuLabel} style={styles.headerButton}>
              <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Avatar user={person} size={92} />
          <AppText variant="title1" align="center" style={styles.name} accessibilityRole="header">
            {displayName(person)}
          </AppText>
          {person.bio ? (
            <AppText variant="callout" tone="secondary" align="center" style={styles.bio}>
              {person.bio}
            </AppText>
          ) : null}
          <View style={styles.stat}>
            <Ionicons name="location-outline" size={14} color={colors.social} />
            <AppText variant="subheadMedium" tone="social">
              {t.friend.sharedPlaces(places.length)}
            </AppText>
          </View>
        </View>

        {cities.length > 0 && (
          <View style={styles.maps}>
            <SectionHeader title={t.cityMaps.theirs(name)} />
            <CityMaps
              cities={cities}
              mine={false}
              onOpen={(city) => router.push({ pathname: '/city-map', params: { userId: person.id, city, name } })}
            />
          </View>
        )}

        <View style={[styles.list, cities.length > 0 && styles.listAfterMaps]}>
          <SectionHeader title={t.friend.theirPlaces} />
          {places.length === 0 ? (
            <EmptyState
              icon="map-outline"
              tint="social"
              title={t.friend.emptyTitle}
              message={t.friend.emptyMessage(person.firstName ?? null)}
            />
          ) : (
            places.map((place, i) => (
              <View key={place.id} style={i > 0 && styles.divided}>
                <PlaceRow
                  place={place}
                  isMine={false}
                  distance={here ? distanceInMeters(here, place) : null}
                  onPress={() => router.push({ pathname: '/place-details', params: { placeId: place.id } })}
                />
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  headerButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: space.xxxl,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: screenPadding,
    paddingTop: space.md,
  },
  name: {
    marginTop: space.md,
  },
  bio: {
    marginTop: space.xs,
    maxWidth: 320,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: space.md,
    paddingHorizontal: space.sm,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.socialSoft,
  },
  maps: {
    marginTop: space.xxl,
    paddingHorizontal: screenPadding,
  },
  list: {
    marginTop: space.xxl,
    paddingHorizontal: screenPadding,
  },
  listAfterMaps: {
    marginTop: space.md,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
});
