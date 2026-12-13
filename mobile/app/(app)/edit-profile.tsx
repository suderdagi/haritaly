import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors, screenPadding, space } from '@/src/theme';
import { useAuth } from '@/src/store/auth';
import { usersAPI } from '@/src/api/users';
import type { PhotoUpload } from '@/src/api/places';
import { getErrorMessage } from '@/src/api/client';
import { haptics } from '@/src/lib/haptics';
import { cleanUsername, USERNAME_PATTERN } from '@/src/lib/usernames';
import { prepareProfilePhoto } from '@/src/utils/preparePhoto';
import { chooseOption, Option } from '@/src/utils/chooseOption';
import { AppText, Avatar, TextField } from '@/src/components/ui';
import { User } from '@/src/types';
import { t } from '@/src/i18n';

const AVATAR_SIZE = 88;

/** What happens to the profile photo on Save. Until then a picked photo is only a file on the phone. */
type PhotoChange = { kind: 'keep' } | { kind: 'new'; photo: PhotoUpload } | { kind: 'remove' };

/** Photo, name, username and bio, in a sheet with Cancel and Save like other iOS edit screens. */
export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [photoChange, setPhotoChange] = useState<PhotoChange>({ kind: 'keep' });
  const [preparingPhoto, setPreparingPhoto] = useState(false);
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
  const textChanged =
    firstName.trim() !== (user.firstName ?? '') ||
    lastName.trim() !== (user.lastName ?? '') ||
    newUsername !== user.username ||
    bio.trim() !== (user.bio ?? '');
  const canSave = (textChanged || photoChange.kind !== 'keep') && usernameOk && !preparingPhoto;

  // The photo as it will look after Save
  const shownPhoto =
    photoChange.kind === 'new' ? photoChange.photo.uri : photoChange.kind === 'remove' ? null : (user.profilePicture ?? null);
  const hasPhoto = !!shownPhoto;

  // ── Photo ───────────────────────────────────────────────────────────────

  const pickPhoto = async (pick: () => Promise<ImagePicker.ImagePickerResult>) => {
    try {
      const result = await pick();
      if (result.canceled || !result.assets[0]) return;
      setPreparingPhoto(true);
      setPhotoChange({ kind: 'new', photo: await prepareProfilePhoto(result.assets[0]) });
      haptics.selection();
    } catch {
      // No camera (a simulator), or a picture that couldn't be read
      Alert.alert(t.editProfile.photoError, t.common.pleaseTryAgain);
    } finally {
      setPreparingPhoto(false);
    }
  };

  // The system photo picker only shares the photo the user picks, so it needs no library permission.
  // Both pickers let the user frame a square, which is what the round avatar shows.
  const chooseFromLibrary = () =>
    pickPhoto(() =>
      ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 })
    );

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t.addPlace.cameraOffTitle, t.editProfile.cameraOffMessage, [
        { text: t.common.notNow, style: 'cancel' },
        { text: t.common.openSettings, onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    pickPhoto(() =>
      ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
        cameraType: ImagePicker.CameraType.front,
      })
    );
  };

  // Taking back a photo picked a moment ago leaves the profile as it was
  const removePhoto = () => setPhotoChange(user.profilePicture ? { kind: 'remove' } : { kind: 'keep' });

  const editPhoto = () => {
    const take: Option = { label: t.addPlace.takePhoto, onPress: takePhoto };
    const choose: Option = { label: t.addPlace.chooseFromLibrary, onPress: chooseFromLibrary };
    const remove: Option = { label: t.editProfile.removePhoto, destructive: true, onPress: removePhoto };
    // An Android alert fits two choices: there, a photo that is set can be removed instead of taking a new one
    const options = !hasPhoto ? [take, choose] : Platform.OS === 'android' ? [choose, remove] : [take, choose, remove];
    chooseOption(t.editProfile.photoTitle, options);
  };

  // ── Save ────────────────────────────────────────────────────────────────

  const save = async () => {
    setSaving(true);
    try {
      let saved: User = user;
      if (photoChange.kind !== 'keep') {
        const updated =
          photoChange.kind === 'new' ? await usersAPI.uploadPhoto(photoChange.photo) : await usersAPI.removePhoto();
        saved = { ...saved, ...updated };
        // The photo is saved now, and stays even if saving the rest fails below
        await updateUser(saved);
        setPhotoChange({ kind: 'keep' });
      }
      if (textChanged) {
        const updated = await usersAPI.updateProfile({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          bio: bio.trim(),
          // Sent only when changed, so saving a name never trips over someone taking the username meanwhile
          ...(newUsername !== user.username ? { username: newUsername } : {}),
        });
        await updateUser({ ...saved, ...updated });
      }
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
        <Pressable
          onPress={editPhoto}
          disabled={saving || preparingPhoto}
          style={styles.photo}
          accessibilityRole="button"
          accessibilityLabel={t.editProfile.photoA11y(hasPhoto)}
          accessibilityState={{ busy: preparingPhoto }}
        >
          <View>
            <Avatar
              user={{
                ...user,
                firstName: firstName || user.firstName,
                lastName: lastName || user.lastName,
                profilePicture: shownPhoto,
              }}
              size={AVATAR_SIZE}
            />
            <View style={styles.badge}>
              {preparingPhoto ? (
                <ActivityIndicator size="small" color={colors.textInverse} />
              ) : (
                <Ionicons name="camera" size={15} color={colors.textInverse} />
              )}
            </View>
          </View>
          <AppText variant="subheadMedium" style={styles.photoLabel}>
            {hasPhoto ? t.editProfile.changePhoto : t.editProfile.addPhoto}
          </AppText>
        </Pressable>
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
  photo: {
    alignSelf: 'center',
    alignItems: 'center',
    paddingVertical: space.lg,
  },
  // A small camera on the avatar's edge says the photo can be changed
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoLabel: {
    marginTop: space.xs,
    color: colors.accent,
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
