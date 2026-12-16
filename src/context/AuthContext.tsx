import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { setAuthToken } from '@/api/client';
import { getMeApi, loginApi, logoutApi, registerApi } from '@/api/endpoints';
import { Child, User } from '@/api/types';
import { registerForPushNotificationsAsync } from '@/utils/notifications';
import { deleteSecureItem, getSecureItem, setSecureItem } from '@/utils/storage';

const TOKEN_KEY = 'acolher_token';
const ONBOARDING_KEY = 'acolher_onboarding_done';

interface AuthContextValue {
  isReady: boolean;
  hasSeenOnboarding: boolean;
  user: User | null;
  childrenList: Child[];
  activeChild: Child | null;
  setActiveChild: (child: Child | null) => void;
  completeOnboarding: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (name: string, email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeChild, setActiveChild] = useState<Child | null>(null);

  const syncUserState = useCallback((nextUser: User | null) => {
    setUser(nextUser);
    const kids = nextUser?.children ?? [];
    setActiveChild((prev) => {
      if (kids.length === 0) return null;
      if (prev) {
        const matched = kids.find((c) => c.id === prev.id);
        if (matched) return matched;
      }
      return kids[0];
    });
  }, []);

  const refreshMe = useCallback(async (): Promise<User | null> => {
    try {
      const me = await getMeApi();
      syncUserState(me);
      return me;
    } catch {
      return null;
    }
  }, [syncUserState]);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        const [onboardingFlag, storedToken] = await Promise.all([
          AsyncStorage.getItem(ONBOARDING_KEY),
          getSecureItem(TOKEN_KEY),
        ]);

        if (!mounted) return;
        setHasSeenOnboarding(onboardingFlag === '1');

        if (storedToken) {
          setAuthToken(storedToken);
          try {
            const me = await getMeApi();
            if (mounted) {
              syncUserState(me);
            }
          } catch {
            setAuthToken(null);
            await deleteSecureItem(TOKEN_KEY);
          }
        }
      } finally {
        if (mounted) {
          setIsReady(true);
        }
      }
    }

    bootstrap();

    return () => {
      mounted = false;
    };
  }, [syncUserState]);

  useEffect(() => {
    if (!user?.id) return;
    registerForPushNotificationsAsync();
  }, [user?.id]);

  const completeOnboarding = useCallback(async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    setHasSeenOnboarding(true);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<User> => {
      const response = await loginApi({
        email,
        password,
        device_name: `acolher-${Platform.OS}`,
      });
      await setSecureItem(TOKEN_KEY, response.token);
      setAuthToken(response.token);
      syncUserState(response.user);
      return response.user;
    },
    [syncUserState]
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const response = await registerApi({
        name,
        email,
        password,
        device_name: `acolher-${Platform.OS}`,
      });
      await setSecureItem(TOKEN_KEY, response.token);
      setAuthToken(response.token);
      syncUserState(response.user);
      return response.user;
    },
    [syncUserState]
  );

  const signOut = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Ignore network errors when clearing local session
    } finally {
      setAuthToken(null);
      await deleteSecureItem(TOKEN_KEY);
      syncUserState(null);
    }
  }, [syncUserState]);

  return (
    <AuthContext.Provider
      value={{
        isReady,
        hasSeenOnboarding,
        user,
        childrenList: user?.children ?? [],
        activeChild,
        setActiveChild,
        completeOnboarding,
        signIn,
        signUp,
        signOut,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
