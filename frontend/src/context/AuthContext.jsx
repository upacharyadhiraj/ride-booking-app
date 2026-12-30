import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/client';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getHomePathForRole(role) {
  switch (role) {
    case 'DRIVER':
      return '/driver/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
    case 'USER':
    default:
      return '/user/dashboard';
  }
}

export function AuthProvider({ children }) {
  const toast = useToast();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());

  const persistSession = useCallback((authData) => {
    const sessionUser = {
      id: authData.id,
      name: authData.name,
      email: authData.email,
      role: authData.role,
    };
    localStorage.setItem(TOKEN_STORAGE_KEY, authData.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(sessionUser));
    setToken(authData.token);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const logout = useCallback((notify = false) => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    if (notify) {
      toast.info('You have been logged out.');
    }
  }, [toast]);

  const updateUserSummary = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout(false);
      toast.error('Session expired or unauthorized. Please sign in again.');
    };
    window.addEventListener('rideflow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('rideflow:unauthorized', handleUnauthorized);
  }, [logout, toast]);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    return persistSession(res.data);
  }, [persistSession]);

  const registerUser = useCallback(async (payload) => {
    const res = await authApi.registerUser(payload);
    return persistSession(res.data);
  }, [persistSession]);

  const registerDriver = useCallback(async (payload) => {
    const res = await authApi.registerDriver(payload);
    return persistSession(res.data);
  }, [persistSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      role: user?.role || null,
      login,
      registerUser,
      registerDriver,
      logout,
      updateUserSummary,
    }),
    [token, user, login, registerUser, registerDriver, logout, updateUserSummary]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
