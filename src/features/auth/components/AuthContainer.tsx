import { useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';
import { domainEvents } from '@shared';
import { useAuth } from '../model/AuthContext';
import type {
  LoginPayload,
  RegisterPayload,
  RiskProfilePatch,
} from '../model/types';
import { InvestorProfileView } from './InvestorProfileView';

/**
 * Smart Container for Investor Authentication & Fiduciary Risk Profile.
 * Emits domainEvents.riskProfileUpdated without importing sibling features.
 */
export function AuthContainer() {
  const dispatch = useDispatch();
  const {
    user,
    origin,
    status,
    error,
    login,
    register,
    updateRiskProfile,
    logout,
    clearError,
  } = useAuth();
  const [savedBanner, setSavedBanner] = useState(false);

  const emitProfileEvent = useCallback(
    (profile: {
      fullName: string;
      riskTolerance: 'conservative' | 'moderate' | 'aggressive';
      investmentBudget: number;
      preferredSectors: string[];
    }) => {
      dispatch(
        domainEvents.riskProfileUpdated({
          fullName: profile.fullName,
          riskTolerance: profile.riskTolerance,
          investmentBudget: profile.investmentBudget,
          preferredSectors: profile.preferredSectors,
        }),
      );
    },
    [dispatch],
  );

  const handleLogin = useCallback(
    async (payload: LoginPayload) => {
      setSavedBanner(false);
      const profile = await login(payload);
      if (profile) emitProfileEvent(profile);
    },
    [emitProfileEvent, login],
  );

  const handleRegister = useCallback(
    async (payload: RegisterPayload) => {
      setSavedBanner(false);
      const profile = await register(payload);
      if (profile) emitProfileEvent(profile);
    },
    [emitProfileEvent, register],
  );

  const handleUpdateRiskProfile = useCallback(
    async (patch: RiskProfilePatch) => {
      setSavedBanner(false);
      const updated = await updateRiskProfile(patch);
      if (updated) {
        setSavedBanner(true);
        emitProfileEvent(updated);
      }
    },
    [emitProfileEvent, updateRiskProfile],
  );

  return (
    <InvestorProfileView
      user={user}
      origin={origin}
      status={status}
      error={error}
      savedBanner={savedBanner}
      onLogin={handleLogin}
      onRegister={handleRegister}
      onUpdateRiskProfile={handleUpdateRiskProfile}
      onLogout={logout}
      onClearError={clearError}
    />
  );
}
