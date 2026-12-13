import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'userToken';

/**
 * The sign-in token works like the account's password until it expires, so it is kept in the iOS Keychain
 * (the Android Keystore): encrypted by the system and never copied to another phone in a backup. AsyncStorage,
 * where it used to be, is a plain file. Web builds, used only for previews, have no keychain.
 */
const useKeychain = Platform.OS !== 'web';

const keychain: SecureStore.SecureStoreOptions = {
  // Readable once the phone has been unlocked after starting, so a request finishing in the background works
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

async function read(): Promise<string | null> {
  if (!useKeychain) return AsyncStorage.getItem(TOKEN_KEY);

  const token = await SecureStore.getItemAsync(TOKEN_KEY, keychain);
  if (token) return token;

  // Earlier versions kept the token in AsyncStorage: move it over once, so updating signs nobody out
  const legacy = await AsyncStorage.getItem(TOKEN_KEY);
  if (legacy) {
    await SecureStore.setItemAsync(TOKEN_KEY, legacy, keychain);
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
  return legacy;
}

// Every request asks for the token. One read is shared until it changes, which also keeps several requests
// at launch from moving the old token at the same time. A failed read isn't kept: the next request tries again.
let current: Promise<string | null> | null = null;

export function getToken(): Promise<string | null> {
  if (!current) {
    const reading = read();
    current = reading;
    reading.catch(() => {
      if (current === reading) current = null;
    });
  }
  return current;
}

export async function setToken(token: string): Promise<void> {
  current = Promise.resolve(token);
  if (useKeychain) await SecureStore.setItemAsync(TOKEN_KEY, token, keychain);
  else await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  current = Promise.resolve(null);
  // A copy left in AsyncStorage by an older version goes too
  await Promise.all([useKeychain && SecureStore.deleteItemAsync(TOKEN_KEY, keychain), AsyncStorage.removeItem(TOKEN_KEY)]);
}
