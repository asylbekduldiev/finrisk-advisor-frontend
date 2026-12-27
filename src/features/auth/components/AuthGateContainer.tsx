import { useCallback, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { domainEvents } from '@shared';
import { useAuth } from '../model/AuthContext';
import type { LoginPayload, RegisterPayload } from '../model/types';
import { AuthGateView } from './AuthGateView';

interface RedirectLocationState {
  from?: {
    pathname: string;
    search?: string;
    hash?: string;
  };
}

/**
 * Smart Container for the Full-Screen Authentication Gate.
 * Preserves navigation state (`location.state.from`) so deep links redirect
 * back to the originally requested protected URL after sign-in.
 */
export function AuthGateContainer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, status, error, login, register, clearError } = useAuth();

  const state = location.state as RedirectLocationState | null;
  const redirectTo = state?.from
    ? `${state.from.pathname}${state.from.search ?? ''}${state.from.hash ?? ''}`
    : '/dashboard';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleLogin = useCallback(
    async (payload: LoginPayload) => {
      const profile = await login(payload);
      if (profile) {
        dispatch(
          domainEvents.riskProfileUpdated({
            fullName: profile.fullName,
            riskTolerance: profile.riskTolerance,
            investmentBudget: profile.investmentBudget,
            preferredSectors: profile.preferredSectors,
          }),
        );
        navigate(redirectTo, { replace: true });
      }
    },
    [dispatch, login, navigate, redirectTo],
  );

  const handleRegister = useCallback(
    async (payload: RegisterPayload) => {
      const profile = await register(payload);
      if (profile) {
        dispatch(
          domainEvents.riskProfileUpdated({
            fullName: profile.fullName,
            riskTolerance: profile.riskTolerance,
            investmentBudget: profile.investmentBudget,
            preferredSectors: profile.preferredSectors,
          }),
        );
        navigate(redirectTo, { replace: true });
      }
    },
    [dispatch, navigate, redirectTo, register],
  );

  return (
    <AuthGateView
      status={status}
      error={error}
      onLogin={handleLogin}
      onRegister={handleRegister}
      onClearError={clearError}
    />
  );
}
