import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCircle2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  AnalyticsDashboardContainer,
  fetchAnalyticsWorkspace,
} from '@features/analytics';
import { AuthContainer, useAuth } from '@features/auth';
import {
  NotificationsContainer,
  fetchNotifications,
  selectUnreadNotificationsCount,
} from '@features/notifications';
import {
  RecommendationsContainer,
  selectRecommendationsCount,
} from '@features/recommendations';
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

type ActiveModule = 'analytics' | 'recommendations' | 'notifications' | 'auth';

const MODULE_META: Record<ActiveModule, { label: string; subtitle: string }> = {
  analytics: {
    label: 'Portfolio Risk Analytics',
    subtitle: 'Neural Ensemble Risk Ceiling (LSTM+FinBERT+XGBoost) & CF Matrix Telemetry',
  },
  recommendations: {
    label: 'Risk-Aware Recommendations',
    subtitle: 'Hybrid Risk-Bounded Recommender · IBCF · UBCF · Explainable AI',
  },
  notifications: {
    label: 'Risk Alerts & Settings',
    subtitle: 'Decoupled extraReducers Event Feed · Split Context Appearance & API Sim',
  },
  auth: {
    label: 'Investor Auth & Risk Profile',
    subtitle: 'FastAPI JWT Session · Fiduciary Risk Ceiling Calibration',
  },
};

export function AppShell() {
  const dispatch = useAppDispatch();
  const [activeModule, setActiveModule] = useState<ActiveModule>('analytics');

  const unreadCount = useAppSelector(selectUnreadNotificationsCount);
  const recommendationsCount = useAppSelector(selectRecommendationsCount);
  const { user } = useAuth();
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
    return () => {
      p1.abort();
      p2.abort();
    };
  }, [dispatch, riskTolerance, investmentBudget]);

  const navItems: {
    id: ActiveModule;
    label: string;
    icon: typeof BarChart3;
    badge?: string | number;
    badgeTone?: 'info' | 'success' | 'neutral';
  }[] = [
    { id: 'analytics', label: 'Risk Analytics', icon: BarChart3 },
    {
      id: 'recommendations',
      label: 'Recommendations',
      icon: Sparkles,
      badge: recommendationsCount > 0 ? recommendationsCount : undefined,
      badgeTone: 'neutral',
    },
    {
      id: 'notifications',
      label: 'Alerts & Settings',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
      badgeTone: 'info',
    },
    { id: 'auth', label: 'Investor Profile', icon: UserCircle2 },
  ];

  const activeMeta = MODULE_META[activeModule];

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">FinRisk Advisor</div>
            <div className="brand-subtitle">Modular SPA · AITU Thesis</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Primary Workspace Modules">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
                onClick={() => setActiveModule(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <Badge tone={item.badgeTone ?? 'neutral'}>{item.badge}</Badge>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="row-between">
            <span className="muted" style={{ fontSize: 12 }}>
              Risk Ceiling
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
              ≤ {RISK_CEILINGS[riskTolerance].toFixed(2)}
            </Badge>
          </div>

          <div className="row-between">
            <span className="muted" style={{ fontSize: 12 }}>
              Network
            </span>
            <Badge tone={isOnline ? 'success' : 'danger'}>
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              {isOnline ? 'Online' : 'Offline'}
            </Badge>
          </div>

          <button
            type="button"
            className="nav-item"
            style={{
              padding: '8px 10px',
              background: 'var(--bg-surface-subtle)',
            }}
            onClick={() => setActiveModule('auth')}
          >
            <span className="nav-item-left">
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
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
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                >
                  {user ? user.fullName : 'Signed Out'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {user ? formatCurrency(user.investmentBudget) : 'Sign in'}
                </div>
              </span>
            </span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>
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
                style={{ width: 'auto', padding: '5px 8px', fontSize: 12 }}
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
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              {theme === 'light' ? 'Dark' : 'Light'}
            </Button>
          </div>
        </header>

        <main className="app-content">
          {activeModule === 'analytics' && (
            <AnalyticsDashboardContainer
              riskTolerance={riskTolerance}
              investmentBudget={investmentBudget}
            />
          )}
          {activeModule === 'recommendations' && (
            <RecommendationsContainer
              riskTolerance={riskTolerance}
              preferredSectors={preferredSectors}
            />
          )}
          {activeModule === 'notifications' && <NotificationsContainer />}
          {activeModule === 'auth' && <AuthContainer />}
        </main>
      </div>
    </div>
  );
}
