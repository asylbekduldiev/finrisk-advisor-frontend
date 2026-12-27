import {
  delay,
  httpRequest,
  isSimulatedOrAbortError,
  setAuthToken,
  type UserRole,
} from '@shared';
import type {
  AuthSessionResult,
  InvestorProfile,
  LoginPayload,
  RegisterPayload,
  RiskProfilePatch,
} from '../model/types';

interface ApiUserResponse {
  id: string;
  email: string;
  full_name: string;
  role?: UserRole;
  risk_tolerance: 'conservative' | 'moderate' | 'aggressive';
  investment_budget: number;
  preferred_sectors: string[];
  created_at: string;
}

interface ApiTokenResponse {
  access_token: string;
  token_type: string;
  user: ApiUserResponse;
}

export const DEMO_INVESTORS: Record<string, InvestorProfile> = {
  'duldiyev.assylbek@astanait.edu.kz': {
    id: 'demo-usr-assylbek',
    email: 'duldiyev.assylbek@astanait.edu.kz',
    fullName: 'Duldiyev Assylbek',
    role: 'admin',
    riskTolerance: 'moderate',
    investmentBudget: 50000,
    preferredSectors: ['FinTech', 'Technology', 'Energy'],
    createdAt: new Date(Date.now() - 30 * 86_400_000).toISOString(),
  },
  'ali.sadyk@finrisk.kz': {
    id: 'demo-usr-ali',
    email: 'ali.sadyk@finrisk.kz',
    fullName: 'Ali Sadykov',
    role: 'manager',
    riskTolerance: 'conservative',
    investmentBudget: 30000,
    preferredSectors: ['Sovereign Debt', 'Banking', 'Precious Metals'],
    createdAt: new Date(Date.now() - 25 * 86_400_000).toISOString(),
  },
  'timur.bagdat@gmail.com': {
    id: 'demo-usr-timur',
    email: 'timur.bagdat@gmail.com',
    fullName: 'Timur Bagdat',
    role: 'user',
    riskTolerance: 'aggressive',
    investmentBudget: 75000,
    preferredSectors: ['Technology', 'Digital Assets', 'FinTech'],
    createdAt: new Date(Date.now() - 20 * 86_400_000).toISOString(),
  },
};

function inferRole(email: string, apiRole?: UserRole): UserRole {
  if (apiRole === 'admin' || apiRole === 'manager' || apiRole === 'user') {
    return apiRole;
  }
  const key = email.trim().toLowerCase();
  return DEMO_INVESTORS[key]?.role ?? 'user';
}

function mapUser(api: ApiUserResponse): InvestorProfile {
  return {
    id: api.id,
    email: api.email,
    fullName: api.full_name,
    role: inferRole(api.email, api.role),
    riskTolerance: api.risk_tolerance,
    investmentBudget: api.investment_budget,
    preferredSectors: api.preferred_sectors ?? [],
    createdAt: api.created_at,
  };
}

export const authApi = {
  async login(
    payload: LoginPayload,
    signal?: AbortSignal,
  ): Promise<AuthSessionResult> {
    try {
      const res = await httpRequest<ApiTokenResponse>('/auth/login', {
        method: 'POST',
        body: payload,
        signal,
      });
      setAuthToken(res.access_token);
      return { user: mapUser(res.user), origin: 'live' };
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      // Preserve explicit 401/400 validation errors from a live FastAPI server
      if (
        error instanceof Error &&
        'status' in error &&
        typeof (error as { status?: number }).status === 'number' &&
        (error as { status: number }).status < 500
      ) {
        throw error;
      }

      // Graceful offline fallback when FastAPI backend is not running locally
      await delay(220, signal);
      const emailKey = payload.email.trim().toLowerCase();
      const matched = DEMO_INVESTORS[emailKey] ?? {
        ...DEMO_INVESTORS['duldiyev.assylbek@astanait.edu.kz'],
        email: emailKey,
      };
      setAuthToken(`demo-jwt-${matched.id}`);
      return { user: matched, origin: 'fallback' };
    }
  },

  async register(
    payload: RegisterPayload,
    signal?: AbortSignal,
  ): Promise<AuthSessionResult> {
    try {
      const res = await httpRequest<ApiTokenResponse>('/auth/register', {
        method: 'POST',
        body: {
          email: payload.email,
          password: payload.password,
          full_name: payload.fullName,
          risk_tolerance: payload.riskTolerance,
          investment_budget: payload.investmentBudget,
          preferred_sectors: payload.preferredSectors,
        },
        signal,
      });
      setAuthToken(res.access_token);
      return { user: mapUser(res.user), origin: 'live' };
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      if (
        error instanceof Error &&
        'status' in error &&
        typeof (error as { status?: number }).status === 'number' &&
        (error as { status: number }).status < 500
      ) {
        throw error;
      }

      await delay(240, signal);
      const user: InvestorProfile = {
        id: `demo-usr-${Date.now().toString(36)}`,
        email: payload.email.trim().toLowerCase(),
        fullName: payload.fullName.trim(),
        role: 'user',
        riskTolerance: payload.riskTolerance,
        investmentBudget: payload.investmentBudget,
        preferredSectors: payload.preferredSectors,
        createdAt: new Date().toISOString(),
      };
      setAuthToken(`demo-jwt-${user.id}`);
      return { user, origin: 'fallback' };
    }
  },

  async fetchMe(signal?: AbortSignal): Promise<AuthSessionResult> {
    const res = await httpRequest<ApiUserResponse>('/auth/me', {
      method: 'GET',
      auth: true,
      signal,
    });
    return { user: mapUser(res), origin: 'live' };
  },

  async updateRiskProfile(
    current: InvestorProfile,
    patch: RiskProfilePatch,
    signal?: AbortSignal,
  ): Promise<AuthSessionResult> {
    try {
      const res = await httpRequest<ApiUserResponse>('/auth/me/risk-profile', {
        method: 'PUT',
        auth: true,
        body: {
          full_name: patch.fullName,
          risk_tolerance: patch.riskTolerance,
          investment_budget: patch.investmentBudget,
          preferred_sectors: patch.preferredSectors,
        },
        signal,
      });
      return { user: mapUser(res), origin: 'live' };
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      await delay(220, signal);
      return {
        user: {
          ...current,
          fullName: patch.fullName,
          riskTolerance: patch.riskTolerance,
          investmentBudget: patch.investmentBudget,
          preferredSectors: patch.preferredSectors,
        },
        origin: 'fallback',
      };
    }
  },
};
