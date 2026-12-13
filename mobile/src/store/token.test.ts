import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory stand-ins for the Keychain and AsyncStorage
const phone = vi.hoisted(() => ({
  keychain: new Map<string, string>(),
  files: new Map<string, string>(),
  failingReads: 0,
}));

vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

vi.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
  getItemAsync: vi.fn(async (key: string) => {
    if (phone.failingReads > 0) {
      phone.failingReads -= 1;
      throw new Error('The keychain could not be read');
    }
    return phone.keychain.get(key) ?? null;
  }),
  setItemAsync: vi.fn(async (key: string, value: string) => {
    phone.keychain.set(key, value);
  }),
  deleteItemAsync: vi.fn(async (key: string) => {
    phone.keychain.delete(key);
  }),
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => phone.files.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => {
      phone.files.set(key, value);
    }),
    removeItem: vi.fn(async (key: string) => {
      phone.files.delete(key);
    }),
  },
}));

const SecureStore = await import('expo-secure-store');

/** A fresh copy of the module, as after an app launch. */
const launch = async () => {
  vi.resetModules();
  return import('./token');
};

beforeEach(() => {
  phone.keychain.clear();
  phone.files.clear();
  phone.failingReads = 0;
  vi.clearAllMocks();
});

describe('sign-in token', () => {
  it('is kept in the keychain, not in AsyncStorage', async () => {
    const { getToken, setToken } = await launch();

    await setToken('token-1');

    expect(phone.keychain.get('userToken')).toBe('token-1');
    expect(phone.files.has('userToken')).toBe(false);
    expect(await getToken()).toBe('token-1');

    // Still there after the app is opened again
    expect(await (await launch()).getToken()).toBe('token-1');
  });

  it('is moved over once from AsyncStorage, where earlier versions kept it', async () => {
    phone.files.set('userToken', 'old-token');
    const { getToken } = await launch();

    // Several requests at launch ask at the same time
    const tokens = await Promise.all([getToken(), getToken(), getToken()]);

    expect(tokens).toEqual(['old-token', 'old-token', 'old-token']);
    expect(phone.keychain.get('userToken')).toBe('old-token');
    expect(phone.files.has('userToken')).toBe(false);
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(1);
  });

  it('is forgotten everywhere on sign-out', async () => {
    phone.keychain.set('userToken', 'token-1');
    phone.files.set('userToken', 'left-over');
    const { clearToken, getToken } = await launch();

    await clearToken();

    expect(phone.keychain.size + phone.files.size).toBe(0);
    expect(await getToken()).toBeNull();
    expect(await (await launch()).getToken()).toBeNull();
  });

  it('is read again after a failed read instead of counting as signed out', async () => {
    phone.keychain.set('userToken', 'token-1');
    phone.failingReads = 1;
    const { getToken } = await launch();

    await expect(getToken()).rejects.toThrow('The keychain could not be read');
    expect(await getToken()).toBe('token-1');
  });
});
