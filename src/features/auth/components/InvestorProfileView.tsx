import { useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  RISK_CEILINGS,
  formatCurrency,
  getInitials,
  type AsyncStatus,
  type DataOrigin,
  type RiskTolerance,
} from '@shared';
import type {
  InvestorProfile,
  LoginPayload,
  RegisterPayload,
  RiskProfilePatch,
} from '../model/types';

const ALL_SECTORS = [
  'FinTech',
  'Technology',
  'Energy',
  'Sovereign Debt',
  'Banking',
  'Precious Metals',
  'Digital Assets',
];

const PERSONAS: { label: string; email: string; tolerance: RiskTolerance }[] = [
  {
    label: 'Duldiyev Assylbek (Moderate · $50k)',
    email: 'duldiyev.assylbek@astanait.edu.kz',
    tolerance: 'moderate',
  },
  {
    label: 'Ali Sadykov (Conservative · $30k)',
    email: 'ali.sadyk@finrisk.kz',
    tolerance: 'conservative',
  },
  {
    label: 'Timur Bagdat (Aggressive · $75k)',
    email: 'timur.bagdat@gmail.com',
    tolerance: 'aggressive',
  },
];

interface InvestorProfileViewProps {
  user: InvestorProfile | null;
  origin: DataOrigin;
  status: AsyncStatus;
  error: string | null;
  savedBanner: boolean;
  onLogin: (payload: LoginPayload) => void;
  onRegister: (payload: RegisterPayload) => void;
  onUpdateRiskProfile: (patch: RiskProfilePatch) => void;
  onLogout: () => void;
  onClearError: () => void;
}

/**
 * Pure Presentational View for Investor Auth & Risk-Tolerance Calibration.
 */
export function InvestorProfileView({
  user,
  origin,
  status,
  error,
  savedBanner,
  onLogin,
  onRegister,
  onUpdateRiskProfile,
  onLogout,
  onClearError,
}: InvestorProfileViewProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('duldiyev.assylbek@astanait.edu.kz');
  const [password, setPassword] = useState('Password123!');
  const [regName, setRegName] = useState('');

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>(
    user?.riskTolerance ?? 'moderate',
  );
  const [budget, setBudget] = useState<number>(user?.investmentBudget ?? 50000);
  const [sectors, setSectors] = useState<string[]>(
    user?.preferredSectors ?? ['FinTech', 'Technology'],
  );

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setRiskTolerance(user.riskTolerance);
      setBudget(user.investmentBudget);
      setSectors(user.preferredSectors);
    }
  }, [user]);

  const isLoading = status === 'loading';

  const toggleSector = (sector: string) => {
    setSectors((prev) =>
      prev.includes(sector)
        ? prev.filter((item) => item !== sector)
        : [...prev, sector],
    );
  };

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    onLogin({ email, password });
  };

  const handleRegister = (e: FormEvent) => {
    e.preventDefault();
    onRegister({
      email,
      password,
      fullName: regName.trim() || 'New Investor',
      riskTolerance,
      investmentBudget: budget,
      preferredSectors: sectors,
    });
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    onUpdateRiskProfile({
      fullName: fullName.trim() || 'Investor',
      riskTolerance,
      investmentBudget: budget,
      preferredSectors: sectors,
    });
  };

  if (!user) {
    return (
      <Card
        title="FinRisk Investor Authentication"
        subtitle="Connects to FastAPI JWT endpoints (/api/v1/auth/login & /register) with automatic offline fallback."
        actions={
          <div className="row-gap">
            <Button
              size="sm"
              variant={authTab === 'login' ? 'primary' : 'secondary'}
              onClick={() => setAuthTab('login')}
            >
              Sign In
            </Button>
            <Button
              size="sm"
              variant={authTab === 'register' ? 'primary' : 'secondary'}
              onClick={() => setAuthTab('register')}
            >
              Register
            </Button>
          </div>
        }
      >
        <div className="stack-md" style={{ maxWidth: 520 }}>
          {error && <ErrorBanner message={error} onRetry={onClearError} />}

          <form
            onSubmit={authTab === 'login' ? handleLogin : handleRegister}
            className="stack-md"
          >
            {authTab === 'register' && (
              <label className="field-label">
                Full Name
                <input
                  className="input"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="field-label">
              Password
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            <Button type="submit" disabled={isLoading}>
              {isLoading
                ? 'Authenticating...'
                : authTab === 'login'
                  ? 'Sign In & Issue JWT'
                  : 'Create Investor Account'}
            </Button>
          </form>

          <div
            style={{
              paddingTop: 12,
              borderTop: '1px solid var(--border-subtle)',
            }}
            className="stack-sm"
          >
            <span className="muted" style={{ fontSize: 12 }}>
              Quick-Switch Seeded Risk Personas (Password123!):
            </span>
            <div className="row-gap">
              {PERSONAS.map((persona) => (
                <Button
                  key={persona.email}
                  size="sm"
                  variant="secondary"
                  disabled={isLoading}
                  onClick={() =>
                    onLogin({ email: persona.email, password: 'Password123!' })
                  }
                >
                  {persona.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid-sidebar-split">
      <Card
        title="Active Investor Profile"
        subtitle="Encapsulated inside AuthContext (Context API)"
        actions={
          <Badge tone={origin === 'live' ? 'success' : 'warning'}>
            {origin === 'live' ? 'Live FastAPI JWT' : 'Offline Seed Mode'}
          </Badge>
        }
      >
        <div className="stack-md">
          <div className="row-gap" style={{ gap: 14 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: 18,
              }}
            >
              {getInitials(user.fullName)}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {user.fullName}
              </div>
              <div className="muted">{user.email}</div>
            </div>
          </div>

          <div className="row-gap">
            <Badge
              tone={
                user.riskTolerance === 'conservative'
                  ? 'success'
                  : user.riskTolerance === 'moderate'
                    ? 'warning'
                    : 'danger'
              }
            >
              {user.riskTolerance.toUpperCase()} · Ceiling ≤{' '}
              {RISK_CEILINGS[user.riskTolerance].toFixed(2)}
            </Badge>
            <Badge tone="info">{formatCurrency(user.investmentBudget)}</Badge>
          </div>

          <div className="stack-sm">
            <span className="muted" style={{ fontSize: 12 }}>
              Switch Seeded Persona:
            </span>
            {PERSONAS.map((p) => (
              <Button
                key={p.email}
                size="sm"
                variant={user.email === p.email ? 'primary' : 'secondary'}
                disabled={isLoading}
                onClick={() =>
                  onLogin({ email: p.email, password: 'Password123!' })
                }
              >
                {p.label}
              </Button>
            ))}
          </div>

          <Button variant="danger" disabled={isLoading} onClick={onLogout}>
            Sign Out (Clear JWT)
          </Button>
        </div>
      </Card>

      <Card
        title="Fiduciary Risk Profile Calibration"
        subtitle="PUT /api/v1/auth/me/risk-profile · Emits domain/riskProfileUpdated to recalibrate Recommendations, Analytics & Alerts."
      >
        <div className="stack-md">
          {error && <ErrorBanner message={error} onRetry={onClearError} />}
          {savedBanner && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--success-bg)',
                color: 'var(--success-text)',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              Risk profile saved! Recommendation risk ceiling (R_pred ≤{' '}
              {RISK_CEILINGS[riskTolerance].toFixed(2)}) and analytics synced.
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="stack-md">
            <div className="grid-2">
              <label className="field-label">
                Investor Full Name
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </label>

              <label className="field-label">
                Investment Budget (USD)
                <input
                  className="input"
                  type="number"
                  min={1000}
                  step={1000}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value) || 10000)}
                  required
                />
              </label>
            </div>

            <label className="field-label">
              Risk Tolerance Ceiling (Neural Ensemble Gating)
              <select
                className="select"
                value={riskTolerance}
                onChange={(e) =>
                  setRiskTolerance(e.target.value as RiskTolerance)
                }
              >
                <option value="conservative">
                  Conservative — Hard Risk Ceiling R_pred ≤ 0.28
                </option>
                <option value="moderate">
                  Moderate — Balanced Risk Ceiling R_pred ≤ 0.58
                </option>
                <option value="aggressive">
                  Aggressive — Full Alpha Universe R_pred ≤ 1.00
                </option>
              </select>
            </label>

            <div className="stack-sm">
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'var(--text-secondary)',
                }}
              >
                Preferred Sectors (+15% Hybrid Match Boost)
              </span>
              <div className="row-gap">
                {ALL_SECTORS.map((sector) => {
                  const selected = sectors.includes(sector);
                  return (
                    <Button
                      key={sector}
                      size="sm"
                      variant={selected ? 'primary' : 'secondary'}
                      onClick={() => toggleSector(sector)}
                    >
                      {selected ? `✓ ${sector}` : sector}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Recalibrating...' : 'Save Risk Profile & Sync Engine'}
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
