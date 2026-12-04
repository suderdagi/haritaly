import React, { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, screenPadding, space } from '@/src/theme';
import { useAuth } from '@/src/store/auth';
import { useUserLocation } from '@/src/store/location';
import { placesAPI } from '@/src/api/places';
import { usersAPI } from '@/src/api/users';
import { getErrorMessage } from '@/src/api/client';
import { getAppConfig } from '@/src/api/config';
import { hasAiConsent, setAiConsent } from '@/src/utils/aiConsent';
import { openWebPage } from '@/src/utils/openWebPage';
import { getDefaultVisibility, setDefaultVisibility, Visibility } from '@/src/lib/preferences';
import { IconName } from '@/src/lib/categories';
import { AppText, Button, ListGroup, ListRow, Segmented, SectionHeader } from '@/src/components/ui';
import { DeleteAccountModal } from '@/src/components/DeleteAccountModal/DeleteAccountModal';
import { t } from '@/src/i18n';

function Point({ icon, children }: { icon: IconName; children: string }) {
  return (
    <View style={styles.point}>
      <Ionicons name={icon} size={16} color={colors.textSecondary} style={styles.pointIcon} />
      <AppText variant="callout" tone="secondary" style={styles.pointText}>
        {children}
      </AppText>
    </View>
  );
}

/** Everything Haritaly shares and with whom, in plain words, with the controls next to each part. */
export default function PrivacyScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const userId = user?.id;
  const { status, requestLocation } = useUserLocation();
  const [visibility, setVisibility] = useState<Visibility>('followers');
  const [counts, setCounts] = useState<{ total: number; private: number } | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [aiAllowed, setAiAllowed] = useState(false);
  const [isPublic, setIsPublic] = useState<boolean | null>(null);
  const [deleting, setDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getDefaultVisibility().then((v) => active && setVisibility(v));
      placesAPI
        .getMyPlaces()
        .then((places) => active && setCounts({ total: places.length, private: places.filter((p) => p.isPrivate).length }))
        .catch(() => {});
      getAppConfig().then((c) => active && setAiAvailable(c.aiSummary));
      if (userId) hasAiConsent(userId).then((a) => active && setAiAllowed(a));
      usersAPI
        .getProfile()
        .then((profile) => active && setIsPublic(profile.isPublic ?? false))
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [userId])
  );

  const privateNote = counts ? t.privacy.privateCount(counts.private, counts.total) : null;

  const savePublic = async (value: boolean) => {
    setIsPublic(value);
    try {
      await usersAPI.updateProfile({ isPublic: value });
    } catch (error) {
      setIsPublic(!value);
      Alert.alert(t.privacy.publicError, getErrorMessage(error, t.common.pleaseTryAgain));
    }
  };

  // Going public is the change that shows your places to more people, so it asks first
  const changePublic = (value: boolean) => {
    if (!value) {
      savePublic(false);
      return;
    }
    Alert.alert(t.privacy.publicConfirmTitle, t.privacy.publicConfirmMessage, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.privacy.makePublic, onPress: () => savePublic(true) },
    ]);
  };

  const locationValue = status === 'granted' ? t.privacy.whileUsing : status === 'denied' ? t.privacy.off : t.privacy.notAsked;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <AppText variant="callout" tone="secondary" style={styles.lead}>
        {t.privacy.lead}
      </AppText>

      <SectionHeader title={t.privacy.yourLocation} />
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <View style={[styles.cardIcon, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="navigate" size={17} color={colors.accent} />
          </View>
          <View style={styles.cardHeadText}>
            <AppText variant="headline">{t.privacy.locationAccess}</AppText>
            <AppText variant="footnote" tone="secondary">
              {locationValue}
            </AppText>
          </View>
        </View>
        <Point icon="map-outline">{t.privacy.usedWhileOpen}</Point>
        <Point icon="eye-off-outline">{t.privacy.exactPosition}</Point>
        <Point icon="time-outline">{t.privacy.neverBackground}</Point>
        <Button
          title={status === 'undetermined' ? t.common.continue : t.common.openSettings}
          variant="secondary"
          size="md"
          onPress={() => (status === 'undetermined' ? requestLocation() : Linking.openSettings())}
          style={styles.cardButton}
        />
      </View>

      <SectionHeader title={t.privacy.yourPlaces} style={styles.sectionGap} />
      <View style={styles.card}>
        <AppText variant="headline">{t.privacy.newPlacesVisibleTo}</AppText>
        <View style={styles.segment}>
          <Segmented
            accessibilityLabel={t.privacy.whoSeesNewPlaces}
            value={visibility}
            onChange={(v) => {
              setVisibility(v);
              setDefaultVisibility(v);
            }}
            options={[
              { value: 'followers', label: t.common.followers, icon: 'people-outline' },
              { value: 'private', label: t.common.onlyMe, icon: 'lock-closed-outline' },
            ]}
          />
        </View>
        <Point icon="people-outline">{t.privacy.followersSee}</Point>
        <Point icon="lock-closed-outline">{t.privacy.privateStaysOff}</Point>
        <Point icon="link-outline">{t.privacy.sharedMapsSee}</Point>
        <AppText variant="footnote" tone="tertiary" style={styles.cardNote}>
          {t.privacy.changePerPlace}
          {privateNote ? ` ${privateNote}` : ''}
        </AppText>
      </View>

      <SectionHeader title={t.privacy.people} style={styles.sectionGap} />
      <ListGroup>
        {isPublic !== null ? (
          <ListRow
            icon={isPublic ? 'globe-outline' : 'lock-closed-outline'}
            tint="accent"
            title={t.privacy.publicAccount}
            subtitle={isPublic ? t.privacy.publicOn : t.privacy.publicOff}
            switchValue={isPublic}
            onSwitchChange={changePublic}
          />
        ) : null}
        <ListRow
          icon="ban-outline"
          title={t.common.blockedPeople}
          subtitle={t.privacy.blockedSubtitle}
          onPress={() => router.push('/blocked-users')}
        />
        {aiAvailable ? (
          <ListRow
            icon="sparkles"
            tint="social"
            title={t.privacy.aiTitle}
            subtitle={t.privacy.aiSubtitle}
            switchValue={aiAllowed}
            onSwitchChange={async (allowed) => {
              setAiAllowed(allowed);
              if (userId) await setAiConsent(userId, allowed);
            }}
          />
        ) : null}
      </ListGroup>
      <AppText variant="footnote" tone="tertiary" style={styles.groupNote}>
        {t.privacy.peopleNote}
      </AppText>

      <SectionHeader title={t.privacy.policies} style={styles.sectionGap} />
      <ListGroup>
        <ListRow icon="shield-checkmark-outline" title={t.common.privacyPolicy} onPress={() => openWebPage('/privacy')} />
        <ListRow icon="document-text-outline" title={t.common.termsOfUse} onPress={() => openWebPage('/terms')} />
      </ListGroup>

      <SectionHeader title={t.privacy.yourAccount} style={styles.sectionGap} />
      <ListGroup>
        <ListRow icon="trash-outline" title={t.common.deleteAccount} destructive chevron={false} onPress={() => setDeleting(true)} />
      </ListGroup>
      <AppText variant="footnote" tone="tertiary" style={styles.groupNote}>
        {t.privacy.deleteNote}
      </AppText>

      <DeleteAccountModal
        visible={deleting}
        onClose={() => setDeleting(false)}
        onDeleted={async () => {
          setDeleting(false);
          await signOut();
          router.replace('/(auth)/login');
          Alert.alert(t.common.accountDeleted, t.common.accountDeletedMessage);
        }}
      />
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
  lead: {
    marginTop: space.xs,
    marginBottom: space.xl,
    marginHorizontal: space.xxs,
  },
  sectionGap: {
    marginTop: space.xl,
  },
  card: {
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    gap: space.sm,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginBottom: space.xxs,
  },
  cardIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeadText: {
    flex: 1,
  },
  cardButton: {
    alignSelf: 'flex-start',
    marginTop: space.xs,
  },
  cardNote: {
    marginTop: space.xxs,
  },
  segment: {
    marginBottom: space.xxs,
  },
  point: {
    flexDirection: 'row',
    gap: space.xs,
  },
  pointIcon: {
    marginTop: 2,
  },
  pointText: {
    flex: 1,
  },
  groupNote: {
    marginTop: space.sm,
    marginHorizontal: space.xxs,
  },
});
