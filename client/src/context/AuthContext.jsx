import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setUnauthorizedHandler } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const queryClient = useQueryClient();

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    return data.user;
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get('/auth/me')
      .then(({ data }) => alive && setUser(data.user))
      .catch(() => alive && setUser(null))
      .finally(() => alive && setBooting(false));
    return () => {
      alive = false;
    };
  }, []);

  const reset = useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  // The API client calls this when a session can't be refreshed any more.
  useEffect(() => {
    setUnauthorizedHandler(reset);
    return () => setUnauthorizedHandler(null);
  }, [reset]);

  // Returns { user } or { challenge } when an admin has two-factor on.
  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    if (data.twoFactorRequired) return { challenge: data.challenge };
    setUser(data.user);
    return { user: data.user };
  }, []);

  const loginTwoFactor = useCallback(async (challenge, code) => {
    const { data } = await api.post('/auth/login/2fa', { challenge, code });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      reset();
    }
  }, [reset]);

  const logoutEverywhere = useCallback(async () => {
    try {
      await api.post('/auth/logout-all');
    } finally {
      reset();
    }
  }, [reset]);

  const value = useMemo(
    () => ({ user, booting, login, loginTwoFactor, register, logout, logoutEverywhere, setUser, refreshUser, reset }),
    [user, booting, login, loginTwoFactor, register, logout, logoutEverywhere, refreshUser, reset],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export const homeFor = (user) => (user?.role === 'admin' ? '/admin' : '/app');
