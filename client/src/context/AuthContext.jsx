import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.api';
import { setUnauthorizedHandler } from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('learnix_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('learnix_token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('learnix_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('learnix_token');
    localStorage.removeItem('learnix_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
  }, [clearSession]);

  const refreshMe = useCallback(async () => {
    const storedToken = localStorage.getItem('learnix_token');
    if (!storedToken) {
      setLoading(false);
      return null;
    }
    try {
      const data = await authApi.me();
      setUser(data.user);
      localStorage.setItem('learnix_user', JSON.stringify(data.user));
      return data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const saveSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('learnix_token', nextToken);
    localStorage.setItem('learnix_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await authApi.login(credentials);
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authApi.register(payload);
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession]
  );

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem('learnix_token')) {
        await authApi.logout();
      }
    } catch {
      // Ignore network/401 error on logout; clear client session regardless
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateUserState = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      localStorage.setItem('learnix_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    refreshMe,
    saveSession,
    updateUserState,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
