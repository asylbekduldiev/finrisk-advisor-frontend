import { Suspense, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  FolderKanban,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Sun,
  Table2,
  UserCircle2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { fetchAnalyticsWorkspace } from '@features/analytics';
import { useAuth } from '@features/auth';
import {
  fetchNotifications,
  selectUnreadNotificationsCount,
} from '@features/notifications';
import {
  fetchProjectsWorkspace,
  selectWorkflowSummary,
} from '@features/projects';
import { selectRecommendationsCount } from '@features/recommendations';
import {
  Badge,
  Button,
  RISK_CEILINGS,
  ROLE_LABELS,
  formatCurrency,
  getInitials,
  useNetworkMode,
  useOnlineStatus,
  useThemeActions,
  useThemeState,
  type NetworkMode,
  type UserRole,
} from '@shared';
import { useAppDispatch, useAppSelector } from './store/hooks';

interface NavEntry {
  to: string;
  label: string;
  icon: typeof BarChart3;
  allowedRoles: UserRole[];
  badge?: string | number;
  badgeTone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
}

function resolveRouteHeader(pathname: string): { label: string; subtitle: string } {
  if (pathname.startsWith('/screener/')) {
    return {
      label: 'Instrument Risk Inspector (Dynamic Route)',
      subtitle: 'Dynamic :instrumentId param · Redux Toolkit createAsyncThunk · LSTM + FinBERT + XGBoost XAI',
    };
  }
  if (pathname.startsWith('/screener')) {
    return {
      label: 'Reactive Market & Risk Screener',
      subtitle: 'URL Query-String Filters · RTK AbortController Cancellation · 2,500 Cosmos DB Instruments',
    };
  }
  if (pathname.startsWith('/recommendations')) {
    return {
      label: 'Risk-Aware Hybrid Recommender',
      subtitle: 'Hybrid / IBCF / UBCF Collaborative Filtering · Fiduciary Risk Gating',
    };
  }
  if (pathname.startsWith('/projects/')) {
    return {
      label: 'Research Project Brief (Dynamic Route)',
      subtitle: 'Dynamic :projectId param · Manager & Administrator Protected Route',
    };
  }
  if (pathname.startsWith('/projects')) {
    return {
      label: 'Investment Research Projects & Kanban',
      subtitle: 'Protected Manager/Admin Route · Due-Diligence Workflow synced via domainEvents',
    };
  }
  if (pathname.startsWith('/visualizations')) {
    return {
      label: 'Data Visualization Studio',
      subtitle: 'Protected Manager/Admin Route · Efficient Frontier · Risk Ceiling Bars · Sector Donut',
    };
  }
  if (pathname.startsWith('/admin/audit')) {
    return {
      label: 'Cosmos DB & RBAC Security Audit',
      subtitle: 'Administrator-Only Nested Route (/admin/audit) · Live Collection Telemetry',
    };
  }
  if (pathname.startsWith('/admin')) {
    return {
      label: 'RBAC User & Role Governance',
      subtitle: 'Administrator-Only Nested Route (/admin/users) · Persistent Azure Cosmos DB Roles',
    };
  }
  if (pathname.startsWith('/alerts')) {
    return {
      label: 'Notifications & Telemetry Settings',
      subtitle: 'Decoupled extraReducers Audit Feed · Split Context Theme & API Simulator',
    };
  }
  if (pathname.startsWith('/profile')) {
    return {
      label: 'Auth & Investor Profile',
      subtitle: 'FastAPI JWT Session · RBAC Role Claim · Fiduciary Risk Calibration',
    };
  }
  return {
    label: 'Executive Risk Dashboard',
    subtitle: 'Weighted Portfolio Risk R_pred · Azure Cosmos DB Live Workspace · Nested Router v3.0',
  };
}

/**
 * Shared Nested Layout Shell (`/` parent route rendering child routes via `<Outlet />`).
 * Displays role-aware sidebar navigation with visual lock indicators on restricted
 * routes so RBAC route guards (`<RequireRole />`) can be verified directly.
 */
export function AppShell() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = useAppSelector(selectUnreadNotificationsCount);
  const recommendationsCount = useAppSelector(selectRecommendationsCount);
  const workflowSummary = useAppSelector(selectWorkflowSummary);
  const { user, logout } = useAuth();
  const { theme } = useThemeState();
  const { toggleTheme } = useThemeActions();
  const { networkMode, changeNetworkMode } = useNetworkMode();
  const isOnline = useOnlineStatus();

  const userRole: UserRole = user?.role ?? 'user';
  const riskTolerance = user?.riskTolerance ?? 'moderate';
  const investmentBudget = user?.investmentBudget ?? 50000;

  useEffect(() => {
    const p1 = dispatch(fetchNotifications());
    const p2 = dispatch(
      fetchAnalyticsWorkspace({ riskTolerance, investmentBudget }),
    );
    const p3 =
      userRole === 'admin' || userRole === 'manager'
        ? dispatch(fetchProjectsWorkspace())
        : null;
    return () => {
      p1.abort();
      p2.abort();
      p3?.abort();
    };
  }, [dispatch, riskTolerance, investmentBudget, userRole]);

  const primaryNav: NavEntry[] = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: BarChart3,
      allowedRoles: ['admin', 'manager', 'user'],
    },
    {
      to: '/recommendations',
      label: 'Recommender',
      icon: Sparkles,
      allowedRoles: ['admin', 'manager', 'user'],
      badge: recommendationsCount > 0 ? recommendationsCount : undefined,
      badgeTone: 'neutral',
    },
    {
      to: '/screener',
      label: 'Market Screener',
      icon: Table2,
      allowedRoles: ['admin', 'manager', 'user'],
      badge: '2.5k',
      badgeTone: 'info',
    },
    {
      to: '/projects',
      label: 'Projects & Tasks',
      icon: FolderKanban,
      allowedRoles: ['admin', 'manager'],
      badge:
        workflowSummary.total > 0 && (userRole === 'admin' || userRole === 'manager')
          ? `${workflowSummary.done}/${workflowSummary.total}`
          : undefined,
      badgeTone: 'success',
    },
    {
      to: '/visualizations',
      label: 'Visualizations',
      icon: Activity,
      allowedRoles: ['admin', 'manager'],
    },
  ];

  const workspaceNav: NavEntry[] = [
    {
      to: '/alerts',
      label: 'Alerts & Settings',
      icon: Bell,
      allowedRoles: ['admin', 'manager', 'user'],
      badge: unreadCount > 0 ? unreadCount : undefined,
      badgeTone: 'info',
    },
    {
      to: '/profile',
      label: 'Auth & Profile',
      icon: UserCircle2,
      allowedRoles: ['admin', 'manager', 'user'],
    },
    {
      to: '/admin/users',
      label: 'RBAC Admin Console',
      icon: ShieldAlert,
      allowedRoles: ['admin'],
      badge: userRole === 'admin' ? 'Admin' : undefined,
      badgeTone: 'danger',
    },
  ];

  const activeMeta = resolveRouteHeader(location.pathname);
  const ceiling = RISK_CEILINGS[riskTolerance];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavItem = (item: NavEntry) => {
    const Icon = item.icon;
    const isAllowed = item.allowedRoles.includes(userRole);
    return (
      <NavLink
        key={item.to}
        to={item.to}
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        style={{
          textDecoration: 'none',
          opacity: isAllowed ? 1 : 0.62,
        }}
        title={
          isAllowed
            ? item.label
            : `Restricted to ${item.allowedRoles.join(' / ')} — click to verify 403 RBAC guard`
        }
      >
        <span className="nav-item-left">
          <Icon size={16} />
          <span>{item.label}</span>
        </span>
        {!isAllowed ? (
          <Badge tone="danger">
            <Lock size={10} /> RBAC
          </Badge>
        ) : item.badge !== undefined ? (
          <Badge tone={item.badgeTone ?? 'neutral'}>{item.badge}</Badge>
        ) : null}
      </NavLink>
    );
  };

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">FinRisk Advisor</div>
            <div className="brand-subtitle">Modular SPA · v3.0 RBAC</div>
          </div>
        </div>

        <div>
          <div className="nav-section-label">Analytics &amp; Delivery</div>
          <nav className="nav-list" aria-label="Core Modules">
            {primaryNav.map(renderNavItem)}
          </nav>
        </div>

        <div>
          <div className="nav-section-label">Account &amp; Governance</div>
          <nav className="nav-list" aria-label="Account Modules">
            {workspaceNav.map(renderNavItem)}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="row-between">
            <span className="muted" style={{ fontSize: 11.5 }}>
              Active RBAC Role
            </span>
            <Badge
              tone={
                userRole === 'admin'
                  ? 'danger'
                  : userRole === 'manager'
                    ? 'warning'
                    : 'info'
              }
            >
              {ROLE_LABELS[userRole]}
            </Badge>
          </div>

          <div className="stack-sm" style={{ gap: 6 }}>
            <div className="row-between">
              <span className="muted" style={{ fontSize: 11.5 }}>
                Fiduciary Ceiling
              </span>
              <Badge
                tone={
                  riskTolerance === 'conservative'
                    ? 'success'
                    : riskTolerance === 'moderate'
                      ? 'warning'
                      : 'danger'
                }
              >
                R_pred ≤ {ceiling.toFixed(2)}
              </Badge>
            </div>
            <div className="risk-meter-track">
              <div
                className="risk-meter-thumb"
                style={{ left: `${Math.min(96, Math.max(4, ceiling * 100))}%` }}
              />
            </div>
          </div>

          <div className="row-between">
            <span className="muted" style={{ fontSize: 11.5 }}>
              Connection
            </span>
            <Badge tone={isOnline ? 'success' : 'danger'}>
              {isOnline ? <Wifi size={11} /> : <WifiOff size={11} />}
              {isOnline ? 'Online' : 'Offline'}
            </Badge>
          </div>

          <NavLink
            to="/profile"
            className="nav-item"
            style={{
              textDecoration: 'none',
              padding: '9px 10px',
              background: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span className="nav-item-left">
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'var(--accent-gradient)',
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {user ? getInitials(user.fullName) : '?'}
              </span>
              <span>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                >
                  {user?.fullName}
                </div>
                <div
                  className="tabular"
                  style={{ fontSize: 11, color: 'var(--text-muted)' }}
                >
                  {user ? formatCurrency(user.investmentBudget) : ''}
                </div>
              </span>
            </span>
          </NavLink>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <div>
            <div className="row-gap" style={{ gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 15.5 }}>
                {activeMeta.label}
              </span>
              <code className="mono muted" style={{ fontSize: 11 }}>
                {location.pathname}
                {location.search}
              </code>
            </div>
            <div className="muted" style={{ fontSize: 12 }}>
              {activeMeta.subtitle}
            </div>
          </div>

          <div className="row-gap">
            <label
              className="row-gap"
              style={{ fontSize: 12, color: 'var(--text-muted)' }}
            >
              <span>API Sim:</span>
              <select
                className="select"
                style={{ width: 'auto', padding: '5px 9px', fontSize: 12 }}
                value={networkMode}
                onChange={(e) =>
                  changeNetworkMode(e.target.value as NetworkMode)
                }
                aria-label="Network Simulation Mode"
              >
                <option value="normal">Normal</option>
                <option value="slow">Slow (1.35s)</option>
                <option value="error">Error (503)</option>
              </select>
            </label>

            <Button
              variant="secondary"
              size="sm"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              title="Sign Out to Auth Gate"
            >
              <LogOut size={14} />
              Sign Out
            </Button>
          </div>
        </header>

        <main className="app-content">
          <Suspense
            fallback={
              <div className="lazy-fallback">
                Loading deferred feature route chunk...
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
