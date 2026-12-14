import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { domainEvents } from '@shared';
import { useAuth } from '../model/AuthContext';
import type { LoginPayload, RegisterPayload } from '../model/types';
import { AuthGateView } from './AuthGateView';

/**
 * Smart Container for the Full-Screen Authentication Gate.
 */
export function AuthGateContainer() {
  const dispatch = useDispatch();
  const { status, error, login, register, clearError } = useAuth();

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
      }
    },
    [dispatch, login],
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
      }
    },
    [dispatch, register],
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
