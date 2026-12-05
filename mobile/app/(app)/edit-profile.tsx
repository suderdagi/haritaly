import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors, screenPadding, space } from '@/src/theme';
import { useAuth } from '@/src/store/auth';
import { usersAPI } from '@/src/api/users';
import { getErrorMessage } from '@/src/api/client';
import { haptics } from '@/src/lib/haptics';
import { cleanUsername, USERNAME_PATTERN } from '@/src/lib/usernames';
import { AppText, Avatar, TextField } from '@/src/components/ui';
import { t } from '@/src/i18n';

/** Name, username and bio, in a sheet with Cancel and Save like other iOS edit screens. */
export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);

  const filled = useRef(!!user);
  useEffect(() => {
    if (!user || filled.current) return;
    filled.current = true;
    setFirstName(user.firstName ?? '');
    setLastName(user.lastName ?? '');
    setUsername(user.username);
    setBio(user.bio ?? '');
  }, [user]);

  if (!user) return null;

  const newUsername = cleanUsername(username);
  const usernameOk = USERNAME_PATTERN.test(newUsername);
  const changed =
    firstName.trim() !== (user.firstName ?? '') ||
    lastName.trim() !== (user.lastName ?? '') ||
    newUsername !== user.username ||
    bio.trim() !== (user.bio ?? '');
  const canSave = changed && usernameOk;

  const save = async () => {
    setSaving(true);
    try {
      const updated = await usersAPI.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        bio: bio.trim(),
        // Sent only when changed, so saving a name never trips over someone taking the username meanwhile
        ...(newUsername !== user.username ? { username: newUsername } : {}),
      });
      await updateUser({ ...user, ...updated });
      haptics.success();
      router.back();
    } catch (error) {
      Alert.alert(t.editProfile.saveError, getErrorMessage(error, t.common.pleaseTryAgain));
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button">
              <AppText variant="body">{t.common.cancel}</AppText>
            </Pressable>
          ),
          headerRight: () =>
            saving ? (
              <ActivityIndicator color={colors.textSecondary} />
            ) : (
              <Pressable onPress={save} disabled={!canSave} hitSlop={10} accessibilityRole="button" accessibilityState={{ disabled: !canSave }}>
                <AppText variant="headline" style={{ color: canSave ? colors.accent : colors.textTertiary }}>
                  {t.common.save}
                </AppText>
              </Pressable>
            ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.avatar}>
          <Avatar user={{ ...user, firstName: firstName || user.firstName, lastName: lastName || user.lastName }} size={88} />
          <AppText variant="footnote" tone="tertiary" style={styles.avatarNote}>
            {t.editProfile.initialsNote}
          </AppText>
        </View>
        <View style={styles.row}>
          <TextField label={t.common.firstName} value={firstName} onChangeText={setFirstName} maxLength={50} autoComplete="given-name" containerStyle={styles.half} />
          <TextField label={t.common.lastName} value={lastName} onChangeText={setLastName} maxLength={50} autoComplete="family-name" containerStyle={styles.half} />
        </View>
        <TextField
          label={t.editProfile.username}
          icon="at"
          value={username}
          // No spaces or capitals in a username: typed ones are taken out right away
          onChangeText={(text) => setUsername(text.replace(/\s/g, '').toLowerCase())}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
          textContentType="username"
          maxLength={21}
          hint={t.editProfile.usernameHint}
          error={newUsername && !usernameOk ? t.editProfile.usernameRules : null}
          containerStyle={styles.field}
        />
        <TextField
          label={t.editProfile.bio}
          value={bio}
          onChangeText={setBio}
          placeholder={t.editProfile.bioPlaceholder}
          multiline
          maxLength={300}
          showCount
          containerStyle={styles.field}
        />
        <TextField label={t.common.email} value={user.email} editable={false} hint={t.editProfile.emailFixed} containerStyle={styles.field} style={styles.readOnly} />
      </ScrollView>
    </KeyboardAvoidingView>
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
  avatar: {
    alignItems: 'center',
    paddingVertical: space.lg,
  },
  avatarNote: {
    marginTop: space.xs,
  },
  row: {
    flexDirection: 'row',
    gap: space.sm,
  },
  half: {
    flex: 1,
  },
  field: {
    marginTop: space.lg,
  },
  readOnly: {
    color: colors.textSecondary,
  },
});
