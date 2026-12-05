import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, screenPadding, space } from '@/src/theme';
import { usersAPI } from '@/src/api/users';
import { followsAPI } from '@/src/api/follows';
import { getErrorMessage } from '@/src/api/client';
import { useAuth } from '@/src/store/auth';
import { useUserLocation } from '@/src/store/location';
import { distanceInMeters } from '@/src/lib/geo';
import { haptics } from '@/src/lib/haptics';
import { chooseOption } from '@/src/utils/chooseOption';
import { confirmBlock } from '@/src/utils/safety';
import { displayName, Place, Profile } from '@/src/types';
import { AppText, Avatar, Button, EmptyState, SectionHeader, Tag } from '@/src/components/ui';
import { PlaceRow } from '@/src/components/place/PlaceRow';
import { CityMaps } from '@/src/components/place/CityMaps';
import { groupByCity } from '@/src/lib/cities';
import { t } from '@/src/i18n';

/**
 * Someone's profile: who they are, how you follow each other, and the places they share with their
 * followers. Until you follow them, the places stay locked and the button asks to follow.
 */
export default function PersonScreen() {
  const router = useRouter();
  const { userId: param } = useLocalSearchParams<{ userId: string }>();
  const userId = Number(param);
  const { user: me } = useAuth();
  const { status: locationStatus, coords } = useUserLocation();

  const [person, setPerson] = useState<Profile | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<'missing' | 'error' | null>(null);

  const isMe = me?.id === userId;

  const load = useCallback(async () => {
    try {
      const profile = await usersAPI.getUser(userId);
      const canSee = me?.id === userId || profile.relation.youFollow === 'ACCEPTED';
      setPlaces(canSee ? await usersAPI.getUserPlaces(userId) : []);
      setPerson(profile);
      setProblem(null);
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      setProblem(status === 404 ? 'missing' : 'error');
    } finally {
      setLoading(false);
    }
  }, [userId, me?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  /** Runs a follow action, then loads the profile again so counts and places match */
  const act = async (action: () => Promise<unknown>, errorTitle: string) => {
    setBusy(true);
    try {
      await action();
      await load();
    } catch (error) {
      Alert.alert(errorTitle, getErrorMessage(error, t.common.pleaseTryAgain));
    } finally {
      setBusy(false);
    }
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
          icon="person-outline"
          tint="social"
          title={t.person.unavailableTitle}
          message={problem === 'missing' ? t.person.missingMessage : t.common.checkConnection}
          actionLabel={t.common.goBack}
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const fullName = displayName(person);
  const name = person.firstName || fullName;
  const { youFollow, followsYou } = person.relation;
  const canSee = isMe || youFollow === 'ACCEPTED';
  const here = locationStatus === 'granted' ? coords : null;
  const cities = groupByCity(places);
  const counts = person._count ?? { places: 0 };

  const follow = () => {
    haptics.tap();
    act(() => followsAPI.follow(person.id), t.person.followError);
  };

  const unfollow = () =>
    Alert.alert(t.person.unfollowTitle(name), t.person.unfollowMessage, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.person.unfollow,
        style: 'destructive',
        onPress: () => act(() => followsAPI.unfollow(person.id), t.person.actionError),
      },
    ]);

  const takeBack = () =>
    Alert.alert(t.person.takeBackTitle, undefined, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.person.takeBack, onPress: () => act(() => followsAPI.unfollow(person.id), t.person.actionError) },
    ]);

  const approve = () => act(() => followsAPI.approve(person.id), t.people.approveError);

  // Declining also offers blocking, so nobody can keep sending unwanted requests
  const decline = () =>
    chooseOption(t.people.declineTitle(fullName), [
      {
        label: t.people.decline,
        onPress: () => act(() => followsAPI.removeFollower(person.id), t.people.declineError),
      },
      { label: t.people.declineAndBlock, destructive: true, onPress: () => confirmBlock(person, () => router.back()) },
    ]);

  const showMenu = () =>
    chooseOption(fullName, [
      ...(followsYou === 'ACCEPTED'
        ? [
            {
              label: t.person.removeFollower,
              onPress: () =>
                Alert.alert(t.person.removeFollowerTitle(name), t.person.removeFollowerMessage, [
                  { text: t.common.cancel, style: 'cancel' },
                  {
                    text: t.person.remove,
                    style: 'destructive',
                    onPress: () => act(() => followsAPI.removeFollower(person.id), t.person.actionError),
                  },
                ]),
            },
          ]
        : []),
      { label: t.common.block(fullName), destructive: true, onPress: () => confirmBlock(person, () => router.back()) },
    ]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: isMe
            ? undefined
            : () => (
                <Pressable
                  onPress={showMenu}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={t.person.menuLabel}
                  style={styles.headerButton}
                >
                  <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
                </Pressable>
              ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Avatar user={person} size={92} />
          <AppText variant="title1" align="center" style={styles.name} accessibilityRole="header">
            {fullName}
          </AppText>
          {person.firstName || person.lastName ? (
            <AppText variant="subhead" tone="secondary" align="center">
              @{person.username}
            </AppText>
          ) : null}
          {person.bio ? (
            <AppText variant="callout" tone="secondary" align="center" style={styles.bio}>
              {person.bio}
            </AppText>
          ) : null}
          {/* The numbers stand out and their words step back, with no dots between them */}
          <View
            style={styles.stats}
            accessible
            accessibilityLabel={t.person.stats(counts.places, counts.followers ?? 0, counts.following ?? 0)}
          >
            {[counts.places, counts.followers ?? 0, counts.following ?? 0].map((value, i) => (
              <AppText key={i} variant="subhead" tone="secondary">
                <AppText variant="subheadMedium">{value}</AppText> {t.person.statWords(counts.places, counts.followers ?? 0)[i]}
              </AppText>
            ))}
          </View>

          {!isMe && (
            <View style={styles.actions}>
              {youFollow === 'ACCEPTED' ? (
                <Button
                  title={t.person.following}
                  icon="checkmark"
                  variant="secondary"
                  onPress={unfollow}
                  loading={busy}
                  style={styles.followButton}
                />
              ) : youFollow === 'PENDING' ? (
                <Button
                  title={t.person.requested}
                  icon="time-outline"
                  variant="secondary"
                  onPress={takeBack}
                  loading={busy}
                  style={styles.followButton}
                />
              ) : (
                <Button
                  title={followsYou === 'ACCEPTED' ? t.people.followBack : t.person.follow}
                  icon="person-add-outline"
                  onPress={follow}
                  loading={busy}
                  style={styles.followButton}
                />
              )}
              {followsYou === 'ACCEPTED' && <Tag label={t.person.followsYou} tint="social" style={styles.followsYou} />}
            </View>
          )}
        </View>

        {followsYou === 'PENDING' && (
          <View style={styles.request}>
            <AppText variant="headline">{t.person.wantsToFollow(name)}</AppText>
            <View style={styles.requestButtons}>
              <Button title={t.people.approve} size="sm" onPress={approve} style={styles.requestButton} />
              <Button
                title={t.people.decline}
                size="sm"
                variant="secondary"
                onPress={decline}
                style={styles.requestButton}
              />
            </View>
          </View>
        )}

        {!canSee ? (
          <EmptyState
            icon="lock-closed-outline"
            tint="social"
            title={youFollow === 'PENDING' ? t.person.requestedTitle : t.person.lockedTitle}
            message={youFollow === 'PENDING' ? t.person.requestedMessage(name) : t.person.lockedMessage(name)}
          />
        ) : (
          <>
            {cities.length > 0 && (
              <View style={styles.maps}>
                <SectionHeader title={t.cityMaps.theirs(name)} />
                <CityMaps
                  cities={cities}
                  mine={isMe}
                  onOpen={(city) => router.push({ pathname: '/city-map', params: { userId: person.id, city, name } })}
                />
              </View>
            )}

            <View style={[styles.list, cities.length > 0 && styles.listAfterMaps]}>
              <SectionHeader title={t.person.theirPlaces} />
              {places.length === 0 ? (
                <EmptyState
                  icon="map-outline"
                  tint="social"
                  title={t.person.emptyTitle}
                  message={t.person.emptyMessage(person.firstName ?? null)}
                />
              ) : (
                places.map((place, i) => (
                  <View key={place.id} style={i > 0 && styles.divided}>
                    <PlaceRow
                      place={place}
                      isMine={isMe}
                      distance={here ? distanceInMeters(here, place) : null}
                      onPress={() => router.push({ pathname: '/place-details', params: { placeId: place.id } })}
                    />
                  </View>
                ))
              )}
            </View>
          </>
        )}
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
  stats: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    columnGap: space.md,
    marginTop: space.sm,
  },
  actions: {
    alignItems: 'center',
    gap: space.sm,
    marginTop: space.md,
  },
  followButton: {
    minWidth: 200,
  },
  followsYou: {
    alignSelf: 'center',
  },
  request: {
    marginTop: space.xl,
    marginHorizontal: screenPadding,
    padding: space.md,
    gap: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.socialSoft,
  },
  requestButtons: {
    flexDirection: 'row',
    gap: space.xs,
  },
  requestButton: {
    flex: 1,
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
