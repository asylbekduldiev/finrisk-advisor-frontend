import { Suspense, lazy, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  FolderKanban,
  LogOut,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Table2,
  UserCircle2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  AnalyticsDashboardContainer,
  fetchAnalyticsWorkspace,
} from '@features/analytics';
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

// Route/Tab-level Code Splitting via React.lazy (strictly importing via public feature barrels!)
const LazyScreenerContainer = lazy(() =>
  import('@features/screener').then((m) => ({ default: m.ScreenerContainer })),
);
const LazyRecommendationsContainer = lazy(() =>
  import('@features/recommendations').then((m) => ({
    default: m.RecommendationsContainer,
  })),
);
const LazyProjectsContainer = lazy(() =>
  import('@features/projects').then((m) => ({ default: m.ProjectsContainer })),
);
const LazyDataVizStudioContainer = lazy(() =>
  import('@features/analytics').then((m) => ({
    default: m.DataVizStudioContainer,
  })),
);
const LazyNotificationsContainer = lazy(() =>
  import('@features/notifications').then((m) => ({
    default: m.NotificationsContainer,
  })),
);
const LazyAuthContainer = lazy(() =>
  import('@features/auth').then((m) => ({ default: m.AuthContainer })),
);
import {
  Badge,
  Button,
  RISK_CEILINGS,
  formatCurrency,
  getInitials,
  useNetworkMode,
  useOnlineStatus,
  useThemeActions,
  useThemeState,
  type NetworkMode,
} from '@shared';
import { useAppDispatch, useAppSelector } from './store/hooks';

type ActiveModule =
  | 'analytics'
  | 'recommendations'
  | 'screener'
  | 'projects'
  | 'dataviz'
  | 'notifications'
  | 'auth';

const MODULE_META: Record<ActiveModule, { label: string; subtitle: string }> = {
  analytics: {
    label: 'Dashboard & Analytics',
    subtitle: 'Executive Risk KPIs · Neural Ensemble Telemetry & CF Matrix Health',
  },
  recommendations: {
    label: 'Risk-Aware Recommender',
    subtitle: 'Hybrid Risk-Bounded Engine (LSTM+FinBERT+XGBoost) · IBCF · UBCF',
  },
  screener: {
    label: 'Market Screener (2,500 Assets)',
    subtitle: 'LO3 Performance Profiling · 2,500-Instrument Risk Grid & Recharts Analytics',
  },
  projects: {
    label: 'Projects & Task Management',
    subtitle: 'Investment Due-Diligence & Fiduciary Rebalancing Kanban Workflow',
  },
  dataviz: {
    label: 'Data Visualization Studio',
    subtitle: 'Interactive Efficient Frontier Scatter · Risk Ceiling Bars · Sector Donut',
  },
  notifications: {
    label: 'Notifications & Settings',
    subtitle: 'Decoupled extraReducers Audit Feed · Split Context Theme & API Sim',
  },
  auth: {
    label: 'Auth & Investor Profile',
    subtitle: 'FastAPI JWT Session · Fiduciary Risk Tolerance Calibration',
  },
};

export function AppShell() {
  const dispatch = useAppDispatch();
  const [activeModule, setActiveModule] = useState<ActiveModule>('analytics');

  const unreadCount = useAppSelector(selectUnreadNotificationsCount);
  const recommendationsCount = useAppSelector(selectRecommendationsCount);
  const workflowSummary = useAppSelector(selectWorkflowSummary);
  const { user, logout } = useAuth();
  const { theme } = useThemeState();
  const { toggleTheme } = useThemeActions();
  const { networkMode, changeNetworkMode } = useNetworkMode();
  const isOnline = useOnlineStatus();

  const riskTolerance = user?.riskTolerance ?? 'moderate';
  const investmentBudget = user?.investmentBudget ?? 50000;
  const preferredSectors = user?.preferredSectors ?? [
    'FinTech',
    'Technology',
    'Energy',
  ];

  useEffect(() => {
    const p1 = dispatch(fetchNotifications());
    const p2 = dispatch(
      fetchAnalyticsWorkspace({ riskTolerance, investmentBudget }),
    );
    const p3 = dispatch(fetchProjectsWorkspace());
    return () => {
      p1.abort();
      p2.abort();
      p3.abort();
    };
  }, [dispatch, riskTolerance, investmentBudget]);

  const primaryNav: {
    id: ActiveModule;
    label: string;
    icon: typeof BarChart3;
    badge?: string | number;
    badgeTone?: 'info' | 'success' | 'neutral';
  }[] = [
    { id: 'analytics', label: 'Dashboard', icon: BarChart3 },
    {
      id: 'recommendations',
      label: 'Recommender',
      icon: Sparkles,
      badge: recommendationsCount > 0 ? recommendationsCount : undefined,
      badgeTone: 'neutral',
    },
    {
      id: 'screener',
      label: 'Market Screener',
      icon: Table2,
      badge: '2.5k',
      badgeTone: 'info',
    },
    {
      id: 'projects',
      label: 'Projects & Tasks',
      icon: FolderKanban,
      badge:
        workflowSummary.total > 0
          ? `${workflowSummary.done}/${workflowSummary.total}`
          : undefined,
      badgeTone: 'success',
    },
    { id: 'dataviz', label: 'Visualizations', icon: Activity },
  ];

  const workspaceNav: {
    id: ActiveModule;
    label: string;
    icon: typeof BarChart3;
    badge?: string | number;
    badgeTone?: 'info' | 'success' | 'neutral';
  }[] = [
    {
      id: 'notifications',
      label: 'Alerts & Settings',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
      badgeTone: 'info',
    },
    { id: 'auth', label: 'Auth & Profile', icon: UserCircle2 },
  ];

  const activeMeta = MODULE_META[activeModule];
  const ceiling = RISK_CEILINGS[riskTolerance];

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">FinRisk Advisor</div>
            <div className="brand-subtitle">Modular SPA · v2.0</div>
          </div>
        </div>

        <div>
          <div className="nav-section-label">Analytics &amp; Delivery</div>
          <nav className="nav-list" aria-label="Core Modules">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
                  onClick={() => setActiveModule(item.id)}
                >
                  <span className="nav-item-left">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <Badge tone={item.badgeTone ?? 'neutral'}>
                      {item.badge}
                    </Badge>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="nav-section-label">Account &amp; System</div>
          <nav className="nav-list" aria-label="Account Modules">
            {workspaceNav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
                  onClick={() => setActiveModule(item.id)}
                >
                  <span className="nav-item-left">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <Badge tone={item.badgeTone ?? 'neutral'}>
                      {item.badge}
                    </Badge>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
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

          <button
            type="button"
            className="nav-item"
            style={{
              padding: '9px 10px',
              background: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            onClick={() => setActiveModule('auth')}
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
          </button>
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
              onClick={logout}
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
                Loading modular feature bundle...
              </div>
            }
          >
            {activeModule === 'analytics' && (
              <AnalyticsDashboardContainer
                riskTolerance={riskTolerance}
                investmentBudget={investmentBudget}
              />
            )}
            {activeModule === 'recommendations' && (
              <LazyRecommendationsContainer
                riskTolerance={riskTolerance}
                preferredSectors={preferredSectors}
              />
            )}
            {activeModule === 'screener' && <LazyScreenerContainer />}
            {activeModule === 'projects' && (
              <LazyProjectsContainer
                currentUserName={user?.fullName ?? 'Duldiyev Assylbek'}
              />
            )}
            {activeModule === 'dataviz' && (
              <LazyDataVizStudioContainer
                riskTolerance={riskTolerance}
                investmentBudget={investmentBudget}
              />
            )}
            {activeModule === 'notifications' && <LazyNotificationsContainer />}
            {activeModule === 'auth' && <LazyAuthContainer />}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
