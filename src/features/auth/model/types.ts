import type { DataOrigin, RiskTolerance, UserRole } from '@shared';

export interface InvestorProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  riskTolerance: RiskTolerance;
  investmentBudget: number;
  preferredSectors: string[];
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  riskTolerance: RiskTolerance;
  investmentBudget: number;
  preferredSectors: string[];
}

export interface RiskProfilePatch {
  fullName: string;
  riskTolerance: RiskTolerance;
  investmentBudget: number;
  preferredSectors: string[];
}

export interface AuthSessionResult {
  user: InvestorProfile;
  origin: DataOrigin;
}
