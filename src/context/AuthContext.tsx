import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import type { AuthStatus } from '../shared/types.ts';

interface AuthContextValue {
  status: AuthStatus;
  loading: boolean;
  refreshStatus: () => Promise<void>;
  setupAdmin: (username: string, password: string, confirmPassword: string) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
}

const INITIAL_STATUS: AuthStatus = {
  needs_setup: false,
  env_override: false,
  suggested_username: 'pastor.mushtaq.bhatti',
  authenticated: false,
  username: null,
};

const AuthContext = createContext<AuthContextValue>({
  status: INITIAL_STATUS,
  loading: true,
  refreshStatus: async () => {},
  setupAdmin: async () => {},
  login: async () => {},
  logout: async () => {},
  logoutAll: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(INITIAL_STATUS);
  const [loading, setLoading] = useState(true);

  const refreshStatus = useCallback(async () => {
    try {
      const data = await apiRequest<AuthStatus>('/api/auth/status', { auth: true });
      if (!data.authenticated) {
        setAuthToken(null);
      }
      setStatus(data);
    } catch {
      setAuthToken(null);
      setStatus(INITIAL_STATUS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const setupAdmin = useCallback(
    async (username: string, password: string, confirmPassword: string) => {
      const res = await apiRequest<{ token: string; username: string }>('/api/auth/setup', {
        method: 'POST',
        body: { username, password, confirm_password: confirmPassword },
      });
      setAuthToken(res.token);
      setStatus({
        needs_setup: false,
        env_override: false,
        suggested_username: res.username,
        authenticated: true,
        username: res.username,
      });
    },
    []
  );

  const login = useCallback(async (username: string, password: string) => {
    const res = await apiRequest<{ token: string; username: string }>('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    setAuthToken(res.token);
    setStatus((prev) => ({
      ...prev,
      needs_setup: false,
      authenticated: true,
      username: res.username,
    }));
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', auth: true });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setStatus((prev) => ({
      ...prev,
      authenticated: false,
      username: null,
    }));
  }, []);

  const logoutAll = useCallback(async () => {
    await apiRequest('/api/auth/logout-all', { method: 'POST', auth: true });
    setAuthToken(null);
    setStatus((prev) => ({
      ...prev,
      authenticated: false,
      username: null,
    }));
  }, []);

  return (
    <AuthContext.Provider
      value={{ status, loading, refreshStatus, setupAdmin, login, logout, logoutAll }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
