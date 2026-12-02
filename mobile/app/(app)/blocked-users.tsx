import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { colors, screenPadding, space } from '@/src/theme';
import { usersAPI } from '@/src/api/users';
import { getErrorMessage } from '@/src/api/client';
import { formatDate } from '@/src/lib/format';
import { haptics } from '@/src/lib/haptics';
import { BlockedUser, displayName } from '@/src/types';
import { AppText, Avatar, Button, EmptyState, ListGroup, ListRow, SkeletonRow } from '@/src/components/ui';
import { t } from '@/src/i18n';

const AVATAR = 40;

export default function BlockedUsersScreen() {
  const [users, setUsers] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setUsers(await usersAPI.getBlocked());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const unblock = (person: BlockedUser) => {
    Alert.alert(
      t.blocked.unblockTitle(displayName(person)),
      t.blocked.unblockMessage,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.blocked.unblock,
          onPress: async () => {
            setBusy(person.id);
            try {
              await usersAPI.unblock(person.id);
              haptics.success();
              setUsers((prev) => prev.filter((u) => u.id !== person.id));
            } catch (error) {
              Alert.alert(t.blocked.unblockError, getErrorMessage(error, t.common.pleaseTryAgain));
            } finally {
              setBusy(null);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <AppText variant="callout" tone="secondary" style={styles.intro}>
        {t.blocked.intro}
      </AppText>

      {loading ? (
        <ListGroup separatorInset={space.md + AVATAR + space.sm}>
          {[0, 1].map((i) => (
            <SkeletonRow key={i} avatar={AVATAR} />
          ))}
        </ListGroup>
      ) : failed ? (
        <EmptyState
          icon="cloud-offline-outline"
          title={t.blocked.loadError}
          message={t.common.checkConnection}
          actionLabel={t.common.tryAgain}
          onAction={() => {
            setLoading(true);
            load();
          }}
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon="shield-checkmark-outline"
          tint="accent"
          title={t.blocked.emptyTitle}
          message={t.blocked.emptyMessage}
        />
      ) : (
        <ListGroup separatorInset={space.md + AVATAR + space.sm}>
          {users.map((person) => (
            <ListRow
              key={person.id}
              title={displayName(person)}
              subtitle={t.blocked.blockedOn(formatDate(person.blockedAt))}
              leading={<Avatar user={person} size={AVATAR} />}
              trailing={
                <Button
                  title={t.blocked.unblock}
                  size="sm"
                  variant="secondary"
                  loading={busy === person.id}
                  onPress={() => unblock(person)}
                />
              }
            />
          ))}
        </ListGroup>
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
    paddingHorizontal: screenPadding,
    paddingBottom: space.xxxl,
  },
  intro: {
    marginTop: space.xs,
    marginBottom: space.lg,
    marginHorizontal: space.xxs,
  },
});
