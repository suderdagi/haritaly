import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Animated, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, screenPadding, space, type } from '@/src/theme';
import { followsAPI } from '@/src/api/follows';
import { getErrorMessage } from '@/src/api/client';
import { haptics } from '@/src/lib/haptics';
import { chooseOption } from '@/src/utils/chooseOption';
import { confirmBlock } from '@/src/utils/safety';
import { displayName, FollowLists, User, UserSearchResult } from '@/src/types';
import {
  AppText,
  Avatar,
  Button,
  EmptyState,
  LargeTitle,
  ListGroup,
  ListRow,
  ScreenHeader,
  SectionHeader,
  Segmented,
  SkeletonRow,
  Tag,
  useScrollTitle,
} from '@/src/components/ui';
import { t } from '@/src/i18n';

const SEARCH_DELAY_MS = 350;
const AVATAR = 44;
const ROW_INSET = space.md + AVATAR + space.sm;
const NOBODY: FollowLists = { following: [], sent: [], followers: [], requests: [] };

type List = 'following' | 'followers';

/**
 * The people you're connected to: requests waiting for your approval, the people you follow (whose
 * places you see) and your followers (who see yours), and a search to find new people to follow.
 */
export default function PeopleScreen() {
  const router = useRouter();
  // `at` changes on every tap, so the same list opens again after switching to the other one here
  const { list: listParam, at } = useLocalSearchParams<{ list?: string; at?: string }>();
  const { scrollY, onScroll } = useScrollTitle();
  const [lists, setLists] = useState<FollowLists>(NOBODY);
  const [list, setList] = useState<List>('following');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Tapping the follower or following count on the profile opens that list
  useEffect(() => {
    if (listParam === 'following' || listParam === 'followers') setList(listParam);
  }, [listParam, at]);

  const load = useCallback(async () => {
    try {
      setLists(await followsAPI.lists());
    } catch (error) {
      Alert.alert(t.people.loadError, getErrorMessage(error, t.common.pleaseTryAgain));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Search people only once the user stops typing
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const found = await followsAPI.searchUsers(q);
        if (active) setResults(found);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  /** Runs an action for one person, then reloads the lists. Resolves to the action's result, or null if it failed. */
  const run = async <T,>(person: User, action: () => Promise<T>, errorTitle: string): Promise<T | null> => {
    setBusy(person.id);
    try {
      const result = await action();
      await load();
      return result;
    } catch (error) {
      Alert.alert(errorTitle, getErrorMessage(error, t.common.pleaseTryAgain));
      return null;
    } finally {
      setBusy(null);
    }
  };

  const follow = async (person: User) => {
    haptics.tap();
    const result = await run(person, () => followsAPI.follow(person.id), t.people.followError);
    if (result) {
      // A public account is followed right away; a private one shows the request as sent
      setResults((prev) =>
        prev.map((u) => (u.id === person.id ? { ...u, relation: { ...u.relation, youFollow: result.status } } : u))
      );
    }
  };

  const approve = async (person: User) => {
    if ((await run(person, () => followsAPI.approve(person.id), t.people.approveError)) !== null) haptics.success();
  };

  // Declining also offers blocking, so nobody can keep sending unwanted requests
  const decline = (person: User) => {
    chooseOption(t.people.declineTitle(displayName(person)), [
      {
        label: t.people.decline,
        onPress: () => run(person, () => followsAPI.removeFollower(person.id), t.people.declineError),
      },
      { label: t.people.declineAndBlock, destructive: true, onPress: () => confirmBlock(person, load) },
    ]);
  };

  const openProfile = (person: User) => router.push({ pathname: '/person', params: { userId: person.id } });

  const followingIds = new Set(lists.following.map((p) => p.id));
  const sentIds = new Set(lists.sent.map((p) => p.id));
  const isSearching = query.trim().length >= 2;
  const people = list === 'following' ? [...lists.following, ...lists.sent] : lists.followers;
  const counts = { following: lists.following.length, followers: lists.followers.length };

  const canFollowBack = (person: User) =>
    list === 'followers' && !followingIds.has(person.id) && !sentIds.has(person.id);

  /** The follow button as a VoiceOver action, since the row around it reads as one element */
  const followActionFor = (person: User, available: boolean, back: boolean) =>
    available
      ? {
          accessibilityActions: [{ name: 'follow', label: back ? t.people.followBack : t.people.follow }],
          onAccessibilityAction: () => follow(person),
        }
      : {};

  /** What you can do next with someone on a list: follow them back, or see that a request is waiting */
  const trailingFor = (person: User) => {
    if (sentIds.has(person.id)) return <Tag label={t.people.requested} icon="time-outline" style={styles.tag} />;
    if (canFollowBack(person)) {
      return (
        <Button
          title={t.people.followBack}
          size="sm"
          variant="tinted"
          loading={busy === person.id}
          onPress={() => follow(person)}
        />
      );
    }
    return undefined;
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title={t.people.title} scrollY={scrollY} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.textTertiary}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        <LargeTitle
          title={t.people.title}
          subtitle={loading ? undefined : t.people.subtitle(counts.followers, counts.following)}
        />

        <View style={styles.searchWrap}>
          <View style={styles.search}>
            <Ionicons name="search" size={18} color={colors.textTertiary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.people.searchPlaceholder}
              placeholderTextColor={colors.textTertiary}
              selectionColor={colors.accent}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              returnKeyType="search"
              style={styles.searchInput}
              accessibilityLabel={t.people.searchPlaceholder}
            />
            {searching && <ActivityIndicator size="small" color={colors.textTertiary} />}
          </View>
        </View>

        {isSearching ? (
          <View style={styles.block}>
            <SectionHeader title={t.people.results} />
            {results.length > 0 ? (
              <ListGroup separatorInset={ROW_INSET}>
                {results.map((person) => (
                  <ListRow
                    key={person.id}
                    title={displayName(person)}
                    subtitle={`@${person.username}`}
                    subtitleLines={1}
                    leading={<Avatar user={person} size={AVATAR} />}
                    onPress={() => openProfile(person)}
                    chevron={false}
                    accessibilityHint={t.people.opensProfile}
                    trailing={
                      <FollowAction person={person} busy={busy === person.id} onFollow={() => follow(person)} />
                    }
                    {...followActionFor(
                      person,
                      person.relation.youFollow === 'NONE',
                      person.relation.followsYou === 'ACCEPTED'
                    )}
                  />
                ))}
              </ListGroup>
            ) : (
              !searching && (
                <AppText variant="callout" tone="secondary" style={styles.noResults}>
                  {t.people.noResults(query.trim())}
                </AppText>
              )
            )}
          </View>
        ) : loading ? (
          <View style={styles.block}>
            <ListGroup separatorInset={ROW_INSET}>
              {[0, 1, 2].map((i) => (
                <SkeletonRow key={i} avatar={AVATAR} />
              ))}
            </ListGroup>
          </View>
        ) : (
          <>
            {lists.requests.length > 0 && (
              <View style={styles.block}>
                <SectionHeader title={t.people.requests} detail={String(lists.requests.length)} />
                <View style={styles.requests}>
                  {lists.requests.map((person) => (
                    <View key={person.id} style={styles.requestCard}>
                      <View style={styles.requestTop}>
                        <Avatar user={person} size={AVATAR} />
                        <View style={styles.requestText}>
                          <AppText variant="headline" numberOfLines={1}>
                            {displayName(person)}
                          </AppText>
                          <AppText variant="footnote" tone="secondary">
                            {t.people.wantsToFollow}
                          </AppText>
                        </View>
                      </View>
                      <View style={styles.requestButtons}>
                        <Button
                          title={t.people.approve}
                          size="sm"
                          onPress={() => approve(person)}
                          loading={busy === person.id}
                          style={styles.requestButton}
                        />
                        <Button
                          title={t.people.decline}
                          size="sm"
                          variant="secondary"
                          onPress={() => decline(person)}
                          style={styles.requestButton}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.block}>
              <Segmented
                accessibilityLabel={t.people.listLabel}
                value={list}
                onChange={setList}
                options={[
                  { value: 'following', label: t.people.following },
                  { value: 'followers', label: t.people.followers },
                ]}
              />
            </View>

            {people.length > 0 ? (
              <View style={styles.listBlock}>
                <ListGroup separatorInset={ROW_INSET}>
                  {people.map((person) => (
                    <ListRow
                      key={person.id}
                      title={displayName(person)}
                      subtitle={`@${person.username}`}
                      subtitleLines={1}
                      leading={<Avatar user={person} size={AVATAR} />}
                      onPress={() => openProfile(person)}
                      chevron={!trailingFor(person)}
                      trailing={trailingFor(person)}
                      accessibilityHint={t.people.opensProfile}
                      {...followActionFor(person, canFollowBack(person), true)}
                    />
                  ))}
                </ListGroup>
                <AppText variant="footnote" tone="tertiary" style={styles.footnote}>
                  {t.people.footnote}
                </AppText>
              </View>
            ) : list === 'following' ? (
              <EmptyState
                icon="person-add-outline"
                tint="social"
                title={t.people.noFollowingTitle}
                message={t.people.noFollowingMessage}
              />
            ) : (
              <EmptyState
                icon="people-outline"
                tint="social"
                title={t.people.noFollowersTitle}
                message={t.people.noFollowersMessage}
              />
            )}
          </>
        )}
      </Animated.ScrollView>
    </View>
  );
}

/** In search results: follow someone, or see that you already do or asked to */
function FollowAction({ person, busy, onFollow }: { person: UserSearchResult; busy: boolean; onFollow: () => void }) {
  switch (person.relation.youFollow) {
    case 'ACCEPTED':
      return <Tag label={t.person.following} icon="checkmark" tint="accent" style={styles.tag} />;
    case 'PENDING':
      return <Tag label={t.people.requested} icon="time-outline" style={styles.tag} />;
    default:
      return (
        <Button
          title={person.relation.followsYou === 'ACCEPTED' ? t.people.followBack : t.people.follow}
          icon="person-add-outline"
          size="sm"
          variant="tinted"
          loading={busy}
          onPress={onFollow}
        />
      );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: space.xxxl,
  },
  searchWrap: {
    paddingHorizontal: screenPadding,
  },
  search: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm + 2,
    borderRadius: radius.md - 2,
    borderCurve: 'continuous',
    backgroundColor: colors.fill,
  },
  searchInput: {
    flex: 1,
    fontSize: type.body.fontSize,
    color: colors.text,
    outlineWidth: 0,
  },
  block: {
    marginTop: space.xl,
    paddingHorizontal: screenPadding,
  },
  listBlock: {
    marginTop: space.md,
    paddingHorizontal: screenPadding,
  },
  noResults: {
    paddingHorizontal: space.xxs,
  },
  requests: {
    gap: space.sm,
  },
  requestCard: {
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  requestTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  requestText: {
    flex: 1,
    gap: 2,
  },
  requestButtons: {
    flexDirection: 'row',
    gap: space.xs,
    marginTop: space.md,
  },
  requestButton: {
    flex: 1,
  },
  footnote: {
    marginTop: space.sm,
    marginHorizontal: space.xxs,
  },
  // Tags line up with the middle of a row, like the buttons beside them
  tag: {
    alignSelf: 'center',
  },
});
