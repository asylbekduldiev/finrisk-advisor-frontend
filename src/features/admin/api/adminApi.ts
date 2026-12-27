import { httpRequest, isSimulatedOrAbortError, type DataOrigin, type UserRole } from '@shared';

export interface AdminUserRecord {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  riskTolerance: string;
  investmentBudget: number;
  preferredSectors: string[];
  createdAt: string;
}

export interface SystemAuditSnapshot {
  generatedAt: string;
  requestedBy: string;
  database: {
    mode: string;
    provider: string;
    database_name: string;
  };
  collections: {
    users: number;
    items: number;
    interactions: number;
    screener_instruments: number;
  };
  roleDistribution: {
    admin: number;
    manager: number;
    user: number;
  };
  origin: DataOrigin;
}

interface ApiAdminUsersResponse {
  count: number;
  users: {
    id: string;
    email: string;
    full_name: string;
    role: UserRole;
    risk_tolerance: string;
    investment_budget: number;
    preferred_sectors: string[];
    created_at: string;
  }[];
}

interface ApiAuditResponse {
  generated_at: string;
  requested_by: string;
  database: { mode: string; provider: string; database_name: string };
  collections: {
    users: number;
    items: number;
    interactions: number;
    screener_instruments: number;
  };
  role_distribution: { admin: number; manager: number; user: number };
}

const FALLBACK_USERS: AdminUserRecord[] = [
  {
    id: 'demo-usr-assylbek',
    email: 'duldiyev.assylbek@astanait.edu.kz',
    fullName: 'Duldiyev Assylbek',
    role: 'admin',
    riskTolerance: 'moderate',
    investmentBudget: 50000,
    preferredSectors: ['FinTech', 'Technology', 'Energy'],
    createdAt: new Date(Date.now() - 30 * 86_400_000).toISOString(),
  },
  {
    id: 'demo-usr-ali',
    email: 'ali.sadyk@finrisk.kz',
    fullName: 'Ali Sadykov',
    role: 'manager',
    riskTolerance: 'conservative',
    investmentBudget: 30000,
    preferredSectors: ['Sovereign Debt', 'Banking', 'Precious Metals'],
    createdAt: new Date(Date.now() - 25 * 86_400_000).toISOString(),
  },
  {
    id: 'demo-usr-timur',
    email: 'timur.bagdat@gmail.com',
    fullName: 'Timur Bagdat',
    role: 'user',
    riskTolerance: 'aggressive',
    investmentBudget: 75000,
    preferredSectors: ['Technology', 'Digital Assets', 'FinTech'],
    createdAt: new Date(Date.now() - 20 * 86_400_000).toISOString(),
  },
];

export const adminApi = {
  async fetchUsers(
    signal?: AbortSignal,
  ): Promise<{ users: AdminUserRecord[]; origin: DataOrigin }> {
    try {
      const res = await httpRequest<ApiAdminUsersResponse>('/admin/users', {
        method: 'GET',
        auth: true,
        signal,
        timeoutMs: 10000,
      });
      return {
        origin: 'live',
        users: res.users.map((u) => ({
          id: u.id,
          email: u.email,
          fullName: u.full_name,
          role: u.role,
          riskTolerance: u.risk_tolerance,
          investmentBudget: u.investment_budget,
          preferredSectors: u.preferred_sectors ?? [],
          createdAt: u.created_at,
        })),
      };
    } catch (err) {
      if (isSimulatedOrAbortError(err)) throw err;
      if (
        err instanceof Error &&
        'status' in err &&
        (err as { status?: number }).status === 403
      ) {
        throw err;
      }
      return { users: FALLBACK_USERS, origin: 'fallback' };
    }
  },

  async updateUserRole(
    userId: string,
    role: UserRole,
    signal?: AbortSignal,
  ): Promise<{ id: string; role: UserRole; origin: DataOrigin }> {
    try {
      const res = await httpRequest<{ id: string; role: UserRole }>(
        `/admin/users/${encodeURIComponent(userId)}/role`,
        {
          method: 'PATCH',
          auth: true,
          body: { role },
          signal,
        },
      );
      return { id: res.id, role: res.role, origin: 'live' };
    } catch (err) {
      if (isSimulatedOrAbortError(err)) throw err;
      if (
        err instanceof Error &&
        'status' in err &&
        typeof (err as { status?: number }).status === 'number' &&
        (err as { status: number }).status < 500
      ) {
        throw err;
      }
      return { id: userId, role, origin: 'fallback' };
    }
  },

  async fetchAudit(signal?: AbortSignal): Promise<SystemAuditSnapshot> {
    try {
      const res = await httpRequest<ApiAuditResponse>('/admin/audit', {
        method: 'GET',
        auth: true,
        signal,
        timeoutMs: 10000,
      });
      return {
        generatedAt: res.generated_at,
        requestedBy: res.requested_by,
        database: res.database,
        collections: res.collections,
        roleDistribution: res.role_distribution,
        origin: 'live',
      };
    } catch (err) {
      if (isSimulatedOrAbortError(err)) throw err;
      if (
        err instanceof Error &&
        'status' in err &&
        (err as { status?: number }).status === 403
      ) {
        throw err;
      }
      return {
        generatedAt: new Date().toISOString(),
        requestedBy: 'duldiyev.assylbek@astanait.edu.kz',
        database: {
          mode: 'offline-preview',
          provider: 'Fallback Seed',
          database_name: 'finrisk_db',
        },
        collections: {
          users: 4,
          items: 10,
          interactions: 80,
          screener_instruments: 2500,
        },
        roleDistribution: { admin: 1, manager: 1, user: 2 },
        origin: 'fallback',
      };
    }
  },
};
