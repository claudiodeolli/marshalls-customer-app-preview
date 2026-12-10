'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AUTH_STORAGE_KEYS, MOCK_AUTHENTICATED_USER } from '@/constants/auth.constants';
import { IS_MOCK } from '@/constants/environment.constants';
import type { AuthContextValue } from '@/interfaces/auth-context-value.interface';
import type { AuthProviderProps } from '@/interfaces/auth-provider-props.interface';
import type { UseAuthResult } from '@/interfaces/use-auth-result.interface';
import type { AuthenticatedUser, AuthStatus, LoginUserData } from '@/models/auth.model';

const AuthContext = createContext<AuthContextValue | null>(null);

function readUserFromStorage(): AuthenticatedUser | null {
  if (typeof window === 'undefined') return null;

  const token = localStorage.getItem('USER_TOKEN');
  const beneficiaryUuid = localStorage.getItem('BENEFICIARY_UUID');

  if (token === null || beneficiaryUuid === null) return null;

  try {
    const rawUser = localStorage.getItem('APP_USER');

    if (rawUser === null) return { beneficiaryUuid };

    const parsedUser: unknown = JSON.parse(rawUser);

    if (typeof parsedUser !== 'object' || parsedUser === null) return { beneficiaryUuid };

    return parsedUser as AuthenticatedUser;
  } catch {
    return { beneficiaryUuid };
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const router = useRouter();

  useEffect(() => {
    if (IS_MOCK) {
      if (typeof window !== 'undefined') {
        for (const storageKey of AUTH_STORAGE_KEYS) localStorage.removeItem(storageKey);
      }

      setUser(MOCK_AUTHENTICATED_USER);
      setStatus('authenticated');
      return;
    }

    const storedUser = readUserFromStorage();

    if (storedUser !== null) {
      setUser(storedUser);
      setStatus('authenticated');
      return;
    }

    setStatus('unauthenticated');
  }, []);

  const login = useCallback((userData: LoginUserData): void => {
    if (IS_MOCK) return;

    const token = userData.userToken ?? userData.token ?? userData.accessToken ?? '';
    const uuid = userData.uuid ?? userData.id ?? userData.sub ?? '';
    const beneficiaryUuid = userData.beneficiaryUuid ?? '';
    const clientId = userData.clientId ?? '';

    localStorage.setItem('USER_TOKEN', token);
    localStorage.setItem('USER_UUID', uuid);
    localStorage.setItem('BENEFICIARY_UUID', beneficiaryUuid);
    localStorage.setItem('CLIENT_ID', clientId);
    localStorage.setItem('APP_USER', JSON.stringify(userData));
    setUser(userData);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    if (IS_MOCK) {
      router.push('/plantao');
      return;
    }

    for (const storageKey of AUTH_STORAGE_KEYS) localStorage.removeItem(storageKey);

    setUser(null);
    setStatus('unauthenticated');
    router.push('/login');
    router.refresh();
  }, [router]);

  return <AuthContext.Provider value={{ user, status, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): UseAuthResult {
  const context = useContext(AuthContext);

  if (context === null) throw new Error('useAuth must be used inside AuthProvider');

  return {
    user: context.user,
    isAuthenticated: context.status === 'authenticated',
    isLoading: context.status === 'loading',
    logout: context.logout,
    login: context.login,
    status: context.status,
    session: context.user === null ? null : { user: context.user },
  };
}
