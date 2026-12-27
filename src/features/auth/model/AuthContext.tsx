import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getAuthToken,
  setAuthToken,
  useLocalStorage,
  type AsyncStatus,
  type DataOrigin,
} from '@shared';
import { authApi, DEMO_INVESTORS } from '../api/authApi';
import type {
  InvestorProfile,
  LoginPayload,
  RegisterPayload,
  RiskProfilePatch,
} from './types';

interface AuthContextValue {
  user: InvestorProfile | null;
  isAuthenticated: boolean;
  hydrating: boolean;
  origin: DataOrigin;
  status: AsyncStatus;
  error: string | null;
  login: (payload: LoginPayload) => Promise<InvestorProfile | null>;
  register: (payload: RegisterPayload) => Promise<InvestorProfile | null>;
  updateRiskProfile: (patch: RiskProfilePatch) => Promise<InvestorProfile | null>;
  logout: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Start unauthenticated on first visit so users experience the real Auth Gate.
  const [rawUser, setUser] = useLocalStorage<InvestorProfile | null>(
    'finrisk.auth.session_v2',
    null,
  );
  const user: InvestorProfile | null = useMemo(() => {
    if (!rawUser) return null;
    if (rawUser.role === 'admin' || rawUser.role === 'manager' || rawUser.role === 'user') {
      return rawUser;
    }
    const inferred =
      DEMO_INVESTORS[rawUser.email.trim().toLowerCase()]?.role ?? 'user';
    return { ...rawUser, role: inferred };
  }, [rawUser]);
  const [hydrating, setHydrating] = useState<boolean>(() => Boolean(getAuthToken()));
  const [origin, setOrigin] = useState<DataOrigin>('live');
  const [status, setStatus] = useState<AsyncStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  // Re-verify persisted JWT token against live FastAPI /auth/me on reload
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setHydrating(false);
      return undefined;
    }
    if (token.startsWith('demo-jwt-')) {
      setOrigin('fallback');
      setHydrating(false);
      return undefined;
    }

    const controller = new AbortController();
    const verifySession = async () => {
      try {
        const res = await authApi.fetchMe(controller.signal);
        setUser(res.user);
        setOrigin(res.origin);
      } catch {
        // Keep locally persisted profile if offline, or clear invalid 401 token
        if (!user) {
          setAuthToken(null);
        }
      } finally {
        setHydrating(false);
      }
    };
    void verifySession();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (payload: LoginPayload): Promise<InvestorProfile | null> => {
      setStatus('loading');
      setError(null);
      try {
        const res = await authApi.login(payload);
        setUser(res.user);
        setOrigin(res.origin);
        setStatus('succeeded');
        return res.user;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Authentication failed');
        setStatus('failed');
        return null;
      }
    },
    [setUser],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<InvestorProfile | null> => {
      setStatus('loading');
      setError(null);
      try {
        const res = await authApi.register(payload);
        setUser(res.user);
        setOrigin(res.origin);
        setStatus('succeeded');
        return res.user;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Registration failed');
        setStatus('failed');
        return null;
      }
    },
    [setUser],
  );

  const updateRiskProfile = useCallback(
    async (patch: RiskProfilePatch): Promise<InvestorProfile | null> => {
      if (!user) return null;
      setStatus('loading');
      setError(null);
      try {
        const res = await authApi.updateRiskProfile(user, patch);
        setUser(res.user);
        setOrigin(res.origin);
        setStatus('succeeded');
        return res.user;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to update risk profile',
        );
        setStatus('failed');
        return null;
      }
    },
    [setUser, user],
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setStatus('idle');
    setError(null);
  }, [setUser]);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      hydrating,
      origin,
      status,
      error,
      login,
      register,
      updateRiskProfile,
      logout,
      clearError,
    }),
    [
      user,
      hydrating,
      origin,
      status,
      error,
      login,
      register,
      updateRiskProfile,
      logout,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
