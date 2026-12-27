import { Suspense, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  FolderKanban,
  LogOut,
  Moon,
  ShieldAlert,
  ShieldCheck,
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
  useOnlineStatus,
  useThemeActions,
  useThemeState,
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
      label: 'Instrument Details',
      subtitle: 'Risk attribution, historical price trajectory, and valuation metrics',
    };
  }
  if (pathname.startsWith('/screener')) {
    return {
      label: 'Market Screener',
      subtitle: 'Multi-factor screening across global equities, ETFs, and sovereign bonds',
    };
  }
  if (pathname.startsWith('/recommendations')) {
    return {
      label: 'Recommendations',
      subtitle: 'Risk-bounded investment ideas aligned with your portfolio mandate',
    };
  }
  if (pathname.startsWith('/projects/')) {
    return {
      label: 'Research Mandate',
      subtitle: 'Due-diligence checklist and linked instrument coverage',
    };
  }
  if (pathname.startsWith('/projects')) {
    return {
      label: 'Research & Tasks',
      subtitle: 'Investment due-diligence pipeline and portfolio review workflow',
    };
  }
  if (pathname.startsWith('/visualizations')) {
    return {
      label: 'Analytics Studio',
      subtitle: 'Efficient frontier positioning, holding risk limits, and sector exposure',
    };
  }
  if (pathname.startsWith('/admin/audit')) {
    return {
      label: 'Platform & Access Policy',
      subtitle: 'Database health overview and workspace role permissions',
    };
  }
  if (pathname.startsWith('/admin')) {
    return {
      label: 'Administration',
      subtitle: 'Manage workspace members and role assignments',
    };
  }
  if (pathname.startsWith('/alerts')) {
    return {
      label: 'Notifications',
      subtitle: 'Activity feed, risk alerts, and workspace preferences',
    };
  }
  if (pathname.startsWith('/profile')) {
    return {
      label: 'Account & Risk',
      subtitle: 'Manage investor mandate, risk ceiling, and preferred sectors',
    };
  }
  return {
    label: 'Portfolio Overview',
    subtitle: 'Executive summary of portfolio risk, allocation, and model status',
  };
}

/**
 * Shared Authenticated Workspace Layout (`/` parent route).
 * Sidebar entries are filtered strictly to routes allowed for the active role.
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

  const primaryNav: NavEntry[] = (
    [
      {
        to: '/dashboard',
        label: 'Overview',
        icon: BarChart3,
        allowedRoles: ['admin', 'manager', 'user'],
      },
      {
        to: '/recommendations',
        label: 'Recommendations',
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
      },
      {
        to: '/projects',
        label: 'Research & Tasks',
        icon: FolderKanban,
        allowedRoles: ['admin', 'manager'],
        badge:
          workflowSummary.total > 0
            ? `${workflowSummary.done}/${workflowSummary.total}`
            : undefined,
        badgeTone: 'success',
      },
      {
        to: '/visualizations',
        label: 'Analytics Studio',
        icon: Activity,
        allowedRoles: ['admin', 'manager'],
      },
    ] as NavEntry[]
  ).filter((item) => item.allowedRoles.includes(userRole));

  const workspaceNav: NavEntry[] = (
    [
      {
        to: '/alerts',
        label: 'Notifications',
        icon: Bell,
        allowedRoles: ['admin', 'manager', 'user'],
        badge: unreadCount > 0 ? unreadCount : undefined,
        badgeTone: 'info',
      },
      {
        to: '/profile',
        label: 'Account & Risk',
        icon: UserCircle2,
        allowedRoles: ['admin', 'manager', 'user'],
      },
      {
        to: '/admin/users',
        label: 'Administration',
        icon: ShieldAlert,
        allowedRoles: ['admin'],
      },
    ] as NavEntry[]
  ).filter((item) => item.allowedRoles.includes(userRole));

  const activeMeta = resolveRouteHeader(location.pathname);
  const ceiling = RISK_CEILINGS[riskTolerance];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavItem = (item: NavEntry) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        style={{ textDecoration: 'none' }}
      >
        <span className="nav-item-left">
          <Icon size={16} />
          <span>{item.label}</span>
        </span>
        {item.badge !== undefined && (
          <Badge tone={item.badgeTone ?? 'neutral'}>{item.badge}</Badge>
        )}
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
            <div className="brand-subtitle">Risk Intelligence</div>
          </div>
        </div>

        <div>
          <div className="nav-section-label">Workspace</div>
          <nav className="nav-list" aria-label="Primary Navigation">
            {primaryNav.map(renderNavItem)}
          </nav>
        </div>

        <div>
          <div className="nav-section-label">Account</div>
          <nav className="nav-list" aria-label="Account Navigation">
            {workspaceNav.map(renderNavItem)}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="row-between">
            <span className="muted" style={{ fontSize: 11.5 }}>
              Role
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
                Risk Limit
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
              Status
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
            <div style={{ fontWeight: 700, fontSize: 15.5 }}>
              {activeMeta.label}
            </div>
            <div className="muted" style={{ fontSize: 12 }}>
              {activeMeta.subtitle}
            </div>
          </div>

          <div className="row-gap">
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
              title="Sign Out"
            >
              <LogOut size={14} />
              Sign Out
            </Button>
          </div>
        </header>

        <main className="app-content">
          <Suspense fallback={<div className="lazy-fallback">Loading...</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
