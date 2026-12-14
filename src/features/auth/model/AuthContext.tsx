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
  origin: DataOrigin;
  status: AsyncStatus;
  error: string | null;
  login: (payload: LoginPayload) => Promise<InvestorProfile | null>;
  register: (payload: RegisterPayload) => Promise<InvestorProfile | null>;
  updateRiskProfile: (patch: RiskProfilePatch) => Promise<InvestorProfile | null>;
  logout: () => void;
  clearError: () => void;
}

const DEFAULT_INVESTOR =
  DEMO_INVESTORS['duldiyev.assylbek@astanait.edu.kz'];

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useLocalStorage<InvestorProfile | null>(
    'finrisk.auth.investor',
    DEFAULT_INVESTOR,
  );
  const [origin, setOrigin] = useState<DataOrigin>('fallback');
  const [status, setStatus] = useState<AsyncStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  // Silently authenticate default demo investor against live FastAPI backend if available
  useEffect(() => {
    const controller = new AbortController();
    const bootstrap = async () => {
      const existingToken = getAuthToken();
      if (existingToken && !existingToken.startsWith('demo-jwt-')) {
        try {
          const res = await authApi.fetchMe(controller.signal);
          setUser(res.user);
          setOrigin(res.origin);
          return;
        } catch {
          // Token expired or backend offline — fall through to silent demo login
        }
      }
      if (user?.email) {
        try {
          const res = await authApi.login(
            { email: user.email, password: 'Password123!' },
            controller.signal,
          );
          setUser(res.user);
          setOrigin(res.origin);
        } catch {
          // Keep stored investor profile in fallback mode
        }
      }
    };
    void bootstrap();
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
        setError(err instanceof Error ? err.message : 'Login failed');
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
