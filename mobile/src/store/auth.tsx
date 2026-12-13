import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setUnauthorizedHandler } from '@/src/api/client';
import { usersAPI } from '@/src/api/users';
import { User } from '@/src/types';
import { clearToken, getToken, setToken } from './token';

const USER_KEY = 'userData';

interface AuthContextType {
  user: User | null;
  userToken: string | null;
  isLoading: boolean;
  signIn: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: User) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const signIn = useCallback(async (token: string, userData: User) => {
    await setToken(token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
    setUserToken(token);
    setUser(userData);
  }, []);

  const signOut = useCallback(async () => {
    await Promise.all([clearToken(), AsyncStorage.removeItem(USER_KEY)]);
    setUserToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback(async (userData: User) => {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
    setUser(userData);
  }, []);

  // Restore the session on app launch
  useEffect(() => {
    (async () => {
      try {
        const [token, userData] = await Promise.all([getToken(), AsyncStorage.getItem(USER_KEY)]);
        if (!token || !userData) {
          // The Keychain outlives the app on iOS: a token without a saved account is left from an earlier install
          if (token) await clearToken();
          return;
        }
        // Read before anything is set, so damaged data leaves the app signed out rather than half signed in
        const stored: User = JSON.parse(userData);
        setUserToken(token);
        setUser(stored);

        // The name or bio may have changed on another phone. An account deleted there answers 401,
        // which signs this phone out too (see the handler below).
        usersAPI
          .getProfile()
          .then(async (fresh) => {
            // Unless the user signed out or switched accounts in the meantime
            if ((await getToken()) === token) await updateUser({ ...stored, ...fresh });
          })
          .catch(() => undefined);
      } catch {
        // Nothing usable was stored: start signed out
      } finally {
        setIsLoading(false);
      }
    })();
  }, [updateUser]);

  // An expired token anywhere in the app sends the user back to login
  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  return (
    <AuthContext.Provider value={{ user, userToken, isLoading, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
