export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export type DataOrigin = 'live' | 'fallback';

export type RiskTolerance = 'conservative' | 'moderate' | 'aggressive';

export type UserRole = 'admin' | 'manager' | 'user';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  manager: 'Risk Manager',
  user: 'Investor',
};

export interface RolePermissionSpec {
  route: string;
  label: string;
  allowedRoles: UserRole[];
  description: string;
}

export const RBAC_PERMISSION_MATRIX: RolePermissionSpec[] = [
  {
    route: '/dashboard',
    label: 'Portfolio Overview',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Weighted risk metrics, capital allocation, and portfolio summary',
  },
  {
    route: '/screener',
    label: 'Market Screener',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Multi-factor screening across 2,500+ global equities, ETFs, and bonds',
  },
  {
    route: '/recommendations',
    label: 'Investment Recommendations',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Risk-bounded asset discovery tailored to your mandate',
  },
  {
    route: '/projects',
    label: 'Research & Mandates',
    allowedRoles: ['admin', 'manager'],
    description: 'Institutional due-diligence boards and portfolio review briefs',
  },
  {
    route: '/visualizations',
    label: 'Analytics Studio',
    allowedRoles: ['admin', 'manager'],
    description: 'Efficient frontier positioning, holding risk limits, and sector exposure',
  },
  {
    route: '/alerts',
    label: 'Notifications',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Activity feed, risk alerts, and workspace preferences',
  },
  {
    route: '/profile',
    label: 'Account & Risk Profile',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Capital budget, risk ceiling, and preferred market sectors',
  },
  {
    route: '/admin/users',
    label: 'Workspace Administration',
    allowedRoles: ['admin'],
    description: 'Member directory, role assignments, and platform overview',
  },
];

export const RISK_CEILINGS: Record<RiskTolerance, number> = {
  conservative: 0.28,
  moderate: 0.58,
  aggressive: 1.0,
};

export interface ApiError {
  code: string;
  message: string;
  status?: number;
}
