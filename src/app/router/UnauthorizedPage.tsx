import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '@features/auth';
import {
  Badge,
  Button,
  Card,
  RBAC_PERMISSION_MATRIX,
  ROLE_LABELS,
  type UserRole,
} from '@shared';

interface UnauthorizedLocationState {
  attemptedPath?: string;
  currentRole?: UserRole;
  requiredRoles?: UserRole[];
}

/**
 * 403 Forbidden — Role-Based Access Control Denial Screen.
 * Clearly documents the blocked URL, user's active role, required roles,
 * and full RBAC matrix for audit transparency and oral defense testing.
 */
export function UnauthorizedPage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const state = (location.state as UnauthorizedLocationState | null) ?? {};
  const currentRole: UserRole = state.currentRole ?? user?.role ?? 'user';
  const requiredRoles: UserRole[] = state.requiredRoles ?? ['admin'];
  const attemptedPath = state.attemptedPath ?? '/admin/users';

  const handleSwitchAccount = () => {
    logout();
    navigate('/login', {
      replace: true,
      state: { from: { pathname: attemptedPath } },
    });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--bg-canvas)',
      }}
    >
      <div className="stack-md" style={{ width: '100%', maxWidth: 820 }}>
        <Card>
          <div className="stack-md">
            <div className="row-between">
              <div className="row-gap">
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    background: 'rgba(239, 68, 68, 0.14)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <ShieldAlert size={22} color="var(--danger-solid)" />
                </div>
                <div>
                  <div className="row-gap">
                    <h1 style={{ margin: 0, fontSize: 22 }}>403 — Access Restricted by RBAC</h1>
                    <Badge tone="danger">UNAUTHORIZED ROLE</Badge>
                  </div>
                  <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
                    Route guard <code className="mono">&lt;RequireRole /&gt;</code> blocked navigation to{' '}
                    <code className="mono">{attemptedPath}</code>.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid-3">
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-subtle)',
                }}
              >
                <div className="muted" style={{ fontSize: 11 }}>Signed-In Account</div>
                <div style={{ fontWeight: 600, fontSize: 13, marginTop: 2 }}>
                  {user?.fullName ?? 'Guest'}
                </div>
                <div className="muted mono" style={{ fontSize: 11 }}>{user?.email}</div>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-subtle)',
                }}
              >
                <div className="muted" style={{ fontSize: 11 }}>Your Active Role</div>
                <div style={{ marginTop: 4 }}>
                  <Badge tone={currentRole === 'manager' ? 'warning' : 'info'}>
                    {ROLE_LABELS[currentRole]} ({currentRole})
                  </Badge>
                </div>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-subtle)',
                }}
              >
                <div className="muted" style={{ fontSize: 11 }}>Required Permission</div>
                <div className="row-gap" style={{ marginTop: 4, gap: 4, flexWrap: 'wrap' }}>
                  {requiredRoles.map((r) => (
                    <Badge key={r} tone={r === 'admin' ? 'danger' : 'warning'}>
                      {ROLE_LABELS[r]}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="row-gap">
              <Link to="/dashboard" className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>
                <ArrowLeft size={14} /> Return to Dashboard
              </Link>
              <Button size="sm" variant="secondary" onClick={handleSwitchAccount}>
                <LogOut size={14} /> Sign Out &amp; Switch Role
              </Button>
            </div>
          </div>
        </Card>

        <Card title="FinRisk Role & Permission Matrix">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                  <th style={{ padding: '8px' }}>Route</th>
                  <th style={{ padding: '8px' }}>Module</th>
                  <th style={{ padding: '8px' }}>Allowed Roles</th>
                  <th style={{ padding: '8px' }}>Your Access</th>
                </tr>
              </thead>
              <tbody>
                {RBAC_PERMISSION_MATRIX.map((row) => {
                  const allowed = row.allowedRoles.includes(currentRole);
                  return (
                    <tr key={row.route} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td className="mono" style={{ padding: '8px', fontSize: 11.5 }}>{row.route}</td>
                      <td style={{ padding: '8px', fontWeight: 600 }}>{row.label}</td>
                      <td style={{ padding: '8px' }}>
                        {row.allowedRoles.map((r) => ROLE_LABELS[r]).join(', ')}
                      </td>
                      <td style={{ padding: '8px' }}>
                        <Badge tone={allowed ? 'success' : 'danger'}>
                          {allowed ? 'ALLOWED' : 'DENIED'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
