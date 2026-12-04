import AsyncStorage from '@react-native-async-storage/async-storage';

// Apple guideline 5.1.2(i): ask before personal data is sent to a third-party AI service.
// The answer is remembered on this device and can be changed in Profile.
const AI_CONSENT_KEY = 'aiSummaryConsent';

// Consent is one person's: it is stored with the account that gave it, so someone else signing in on the
// same phone is asked again instead of inheriting it. An answer saved without an account counts as none.
const granted = (userId: number) => `granted:${userId}`;

export async function hasAiConsent(userId: number): Promise<boolean> {
  return (await AsyncStorage.getItem(AI_CONSENT_KEY)) === granted(userId);
}

export async function setAiConsent(userId: number, allowed: boolean): Promise<void> {
  if (allowed) await AsyncStorage.setItem(AI_CONSENT_KEY, granted(userId));
  else await AsyncStorage.removeItem(AI_CONSENT_KEY);
}
