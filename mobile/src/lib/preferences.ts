import AsyncStorage from '@react-native-async-storage/async-storage';

/** A new place is shared with your followers or kept to yourself. */
export type Visibility = 'followers' | 'private';

const DEFAULT_VISIBILITY_KEY = 'defaultPlaceVisibility';

/**
 * Who sees a new place unless the user picks otherwise while saving it. Kept on this device.
 * Anything but "private" means followers, which also covers "friends" saved by older versions.
 */
export async function getDefaultVisibility(): Promise<Visibility> {
  return (await AsyncStorage.getItem(DEFAULT_VISIBILITY_KEY)) === 'private' ? 'private' : 'followers';
}

export async function setDefaultVisibility(value: Visibility): Promise<void> {
  await AsyncStorage.setItem(DEFAULT_VISIBILITY_KEY, value);
}
