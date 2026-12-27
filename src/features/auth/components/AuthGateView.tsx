import { useState, type FormEvent } from 'react';
import {
  Activity,
  BarChart3,
  Eye,
  EyeOff,
  FolderKanban,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Badge,
  Button,
  ErrorBanner,
  RISK_CEILINGS,
  ROLE_LABELS,
  type AsyncStatus,
  type RiskTolerance,
  type UserRole,
} from '@shared';
import type { LoginPayload, RegisterPayload } from '../model/types';

const DEMO_PERSONAS: {
  name: string;
  email: string;
  role: UserRole;
  scope: string;
  tolerance: RiskTolerance;
  budget: string;
}[] = [
  {
    name: 'Duldiyev Assylbek',
    email: 'duldiyev.assylbek@astanait.edu.kz',
    role: 'admin',
    scope: 'Full Access + /admin RBAC Console',
    tolerance: 'moderate',
    budget: '$50,000',
  },
  {
    name: 'Ali Sadykov',
    email: 'ali.sadyk@finrisk.kz',
    role: 'manager',
    scope: 'Projects & DataViz (Blocked: /admin)',
    tolerance: 'conservative',
    budget: '$30,000',
  },
  {
    name: 'Timur Bagdat',
    email: 'timur.bagdat@gmail.com',
    role: 'user',
    scope: 'Investor View (Blocked: /projects, /admin)',
    tolerance: 'aggressive',
    budget: '$75,000',
  },
];

interface AuthGateViewProps {
  status: AsyncStatus;
  error: string | null;
  onLogin: (payload: LoginPayload) => void;
  onRegister: (payload: RegisterPayload) => void;
  onClearError: () => void;
}

function getPasswordStrength(password: string): {
  label: string;
  pct: number;
  color: string;
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { label: 'Weak', pct: 28, color: 'var(--danger-solid)' };
  if (score === 2) return { label: 'Fair', pct: 55, color: 'var(--warning-solid)' };
  if (score === 3) return { label: 'Good', pct: 80, color: 'var(--accent-primary)' };
  return { label: 'Strong', pct: 100, color: 'var(--success-solid)' };
}

/**
 * Pure Presentational Split-Screen Authentication Gate (Sign In & Register).
 */
export function AuthGateView({
  status,
  error,
  onLogin,
  onRegister,
  onClearError,
}: AuthGateViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('duldiyev.assylbek@astanait.edu.kz');
  const [password, setPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>('moderate');
  const [budget, setBudget] = useState(50000);
  const [validationError, setValidationError] = useState<string | null>(null);

  const isLoading = status === 'loading';
  const strength = getPasswordStrength(password);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);

    if (!email.trim().includes('@')) {
      setValidationError('Please enter a valid investor email address.');
      return;
    }
    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'login') {
      onLogin({ email: email.trim(), password });
    } else {
      if (fullName.trim().length < 2) {
        setValidationError('Please enter your full name.');
        return;
      }
      onRegister({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        riskTolerance,
        investmentBudget: budget,
        preferredSectors: ['FinTech', 'Technology', 'Sovereign Debt'],
      });
    }
  };

  return (
    <div className="auth-gate">
      {/* Left Institutional Showcase Hero */}
      <section className="auth-hero">
        <div>
          <div className="row-between">
            <div className="brand-lockup" style={{ padding: 0 }}>
              <div className="brand-mark">
                <ShieldCheck size={20} />
              </div>
              <div>
                <div className="brand-title">FinRisk Advisor</div>
                <div className="brand-subtitle">
                  Institutional Risk &amp; Modular SPA v2.0
                </div>
              </div>
            </div>
            <Badge tone="success">Live FastAPI + Azure Cloud</Badge>
          </div>

          <h1 className="auth-hero-title">
            Risk-Aware Portfolio{' '}
            <span className="auth-hero-gradient">Intelligence &amp; Analytics</span>
          </h1>
          <p className="muted" style={{ fontSize: 15, maxWidth: 540, margin: 0 }}>
            Modular React 19 + Redux Toolkit architecture integrating neural
            ensemble risk forecasting (<strong>LSTM + FinBERT + XGBoost</strong>),
            collaborative filtering, portfolio due-diligence workflows, and
            real-time interactive data visualizations.
          </p>

          <div className="auth-feature-grid">
            <div className="auth-feature-tile">
              <div className="row-gap" style={{ marginBottom: 6 }}>
                <BarChart3 size={16} color="var(--accent-primary)" />
                <strong style={{ fontSize: 13 }}>Dashboard &amp; Analytics</strong>
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Weighted portfolio risk R_pred, CF matrix density, and live KPIs.
              </div>
            </div>

            <div className="auth-feature-tile">
              <div className="row-gap" style={{ marginBottom: 6 }}>
                <FolderKanban size={16} color="var(--success-solid)" />
                <strong style={{ fontSize: 13 }}>Research Projects &amp; Tasks</strong>
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Kanban due-diligence &amp; rebalancing workflow synced across slices.
              </div>
            </div>

            <div className="auth-feature-tile">
              <div className="row-gap" style={{ marginBottom: 6 }}>
                <Activity size={16} color="var(--accent-secondary)" />
                <strong style={{ fontSize: 13 }}>Data Visualization Studio</strong>
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Risk-Return Frontier scatter, XAI breakdown bars, and price curves.
              </div>
            </div>

            <div className="auth-feature-tile">
              <div className="row-gap" style={{ marginBottom: 6 }}>
                <Sparkles size={16} color="var(--warning-solid)" />
                <strong style={{ fontSize: 13 }}>Hybrid Risk Recommender</strong>
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Fiduciary ceiling gating (≤0.28 / ≤0.58) with IBCF &amp; UBCF switching.
              </div>
            </div>
          </div>
        </div>

        <div
          className="row-between"
          style={{
            marginTop: 28,
            paddingTop: 16,
            borderTop: '1px solid var(--border-subtle)',
            fontSize: 12,
          }}
        >
          <span className="muted">
            Astana IT University · Advanced Frontend (LO1) &amp; Master&apos;s Thesis
          </span>
          <span className="mono muted">5 Vertical Slices · 0 Cycles</span>
        </div>
      </section>

      {/* Right Glassmorphic Sign-In / Sign-Up Card */}
      <section className="auth-panel-wrap">
        <div className="auth-card stack-md">
          <div className="row-between">
            <div>
              <h2 style={{ margin: 0, fontSize: 21, letterSpacing: '-0.02em' }}>
                {mode === 'login' ? 'Welcome Back' : 'Create Investor Account'}
              </h2>
              <p className="muted" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
                {mode === 'login'
                  ? 'Authenticate via FastAPI JWT Bearer token'
                  : 'Register with fiduciary risk ceiling calibration'}
              </p>
            </div>
            <Lock size={18} color="var(--accent-primary)" />
          </div>

          <div className="segmented-control" style={{ width: '100%' }}>
            <button
              type="button"
              className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('login');
                setValidationError(null);
                onClearError();
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`segmented-btn ${mode === 'register' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('register');
                setValidationError(null);
                onClearError();
              }}
            >
              Create Account
            </button>
          </div>

          {(error || validationError) && (
            <ErrorBanner
              title="Authentication Notice"
              message={validationError ?? error ?? ''}
              onRetry={() => {
                setValidationError(null);
                onClearError();
              }}
            />
          )}

          <form onSubmit={handleSubmit} className="stack-md">
            {mode === 'register' && (
              <label className="field-label">
                Full Name
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Duldiyev Assylbek"
                  required
                />
              </label>
            )}

            <label className="field-label">
              Investor Email
              <input
                className="input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="field-label">
              Password
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingRight: 38 }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {mode === 'register' && (
              <>
                <div className="stack-sm" style={{ gap: 4 }}>
                  <div className="row-between" style={{ fontSize: 11.5 }}>
                    <span className="muted">Password Strength</span>
                    <strong style={{ color: strength.color }}>
                      {strength.label}
                    </strong>
                  </div>
                  <div
                    style={{
                      height: 5,
                      borderRadius: 99,
                      background: 'var(--bg-surface-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${strength.pct}%`,
                        height: '100%',
                        background: strength.color,
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <label className="field-label">
                    Risk Tolerance
                    <select
                      className="select"
                      value={riskTolerance}
                      onChange={(e) =>
                        setRiskTolerance(e.target.value as RiskTolerance)
                      }
                    >
                      <option value="conservative">Conservative (≤ 0.28)</option>
                      <option value="moderate">Moderate (≤ 0.58)</option>
                      <option value="aggressive">Aggressive (≤ 1.00)</option>
                    </select>
                  </label>
                  <label className="field-label">
                    Budget (USD)
                    <input
                      className="input"
                      type="number"
                      min={1000}
                      step={1000}
                      value={budget}
                      onChange={(e) =>
                        setBudget(Number(e.target.value) || 25000)
                      }
                    />
                  </label>
                </div>
              </>
            )}

            <Button type="submit" disabled={isLoading} style={{ width: '100%' }}>
              {isLoading
                ? 'Authenticating with FastAPI...'
                : mode === 'login'
                  ? 'Sign In to Workspace'
                  : 'Create Account & Enter Workspace'}
            </Button>
          </form>

          <div
            style={{
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
            }}
            className="stack-sm"
          >
            <div className="row-between">
              <span className="muted" style={{ fontSize: 11.5 }}>
                1-Click Seeded Demo Investors (Password123!)
              </span>
            </div>
            <div className="stack-sm" style={{ gap: 6 }}>
              {DEMO_PERSONAS.map((persona) => (
                <button
                  key={persona.email}
                  type="button"
                  disabled={isLoading}
                  onClick={() =>
                    onLogin({ email: persona.email, password: 'Password123!' })
                  }
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <div>
                    <div className="row-gap" style={{ gap: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {persona.name}
                      </span>
                      <Badge
                        tone={
                          persona.role === 'admin'
                            ? 'danger'
                            : persona.role === 'manager'
                              ? 'warning'
                              : 'info'
                        }
                      >
                        {ROLE_LABELS[persona.role]}
                      </Badge>
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {persona.email} · {persona.scope}
                    </div>
                  </div>
                  <div className="row-gap">
                    <Badge
                      tone={
                        persona.tolerance === 'conservative'
                          ? 'success'
                          : persona.tolerance === 'moderate'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      ≤ {RISK_CEILINGS[persona.tolerance].toFixed(2)}
                    </Badge>
                    <span className="mono" style={{ fontSize: 11.5 }}>
                      {persona.budget}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
