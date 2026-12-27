export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export type NetworkMode = 'normal' | 'slow' | 'error';

export type DataOrigin = 'live' | 'fallback';

export type RiskTolerance = 'conservative' | 'moderate' | 'aggressive';

export type UserRole = 'admin' | 'manager' | 'user';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  manager: 'Risk Manager',
  user: 'Regular Investor',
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
    label: 'Overview Dashboard',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Executive portfolio risk KPIs and market summary',
  },
  {
    route: '/screener & /screener/:instrumentId',
    label: 'Reactive Market Screener (2,500)',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Debounced URL-synced search, virtualization, and dynamic XAI detail view',
  },
  {
    route: '/recommendations',
    label: 'Hybrid Recommender',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Hybrid / IBCF / UBCF risk-bounded recommendations',
  },
  {
    route: '/projects & /projects/:projectId',
    label: 'Research Projects & Kanban',
    allowedRoles: ['admin', 'manager'],
    description: 'Institutional due-diligence boards and dynamic project briefs',
  },
  {
    route: '/visualizations',
    label: 'Data Visualization Studio',
    allowedRoles: ['admin', 'manager'],
    description: 'Efficient frontier scatter, XAI breakdown charts, CF matrix stats',
  },
  {
    route: '/alerts',
    label: 'Risk Alerts & Events',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Cross-feature domain event feed and network simulator',
  },
  {
    route: '/profile',
    label: 'Investor Profile',
    allowedRoles: ['admin', 'manager', 'user'],
    description: 'Personal fiduciary risk ceiling and sector preferences',
  },
  {
    route: '/admin/users & /admin/audit',
    label: 'RBAC Admin Console',
    allowedRoles: ['admin'],
    description: 'Role governance, Cosmos DB collection telemetry, security audit',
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
