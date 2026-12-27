import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { RefreshCw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  ROLE_LABELS,
  Skeleton,
  formatCurrency,
  type UserRole,
} from '@shared';
import {
  clearAdminError,
  fetchAdminUsersAsync,
  selectAdminSlice,
  updateUserRoleAsync,
} from '../model/adminSlice';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

export function AdminUsersPage() {
  const dispatch = useDispatch<AnyDispatch>();
  const slice = useSelector(selectAdminSlice);

  useEffect(() => {
    const p = dispatch(fetchAdminUsersAsync());
    return () => p.abort();
  }, [dispatch]);

  const handleRoleChange = (userId: string, role: UserRole) => {
    void dispatch(updateUserRoleAsync({ userId, role }));
  };

  return (
    <Card
      title="Workspace Members"
      actions={
        <div className="row-gap">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => dispatch(fetchAdminUsersAsync())}
            disabled={slice.usersStatus === 'loading'}
          >
            <RefreshCw size={13} /> Reload
          </Button>
        </div>
      }
    >
      {slice.error && (
        <div style={{ marginBottom: 12 }}>
          <ErrorBanner
            title="Admin RBAC Notice"
            message={slice.error}
            onRetry={() => dispatch(clearAdminError())}
          />
        </div>
      )}

      {slice.usersStatus === 'loading' && slice.users.length === 0 ? (
        <div className="stack-sm">
          <Skeleton height={42} />
          <Skeleton height={42} />
          <Skeleton height={42} />
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                <th style={{ padding: '10px 8px' }}>Account</th>
                <th style={{ padding: '10px 8px' }}>Current Role</th>
                <th style={{ padding: '10px 8px' }}>Risk Profile</th>
                <th style={{ padding: '10px 8px' }}>Budget</th>
                <th style={{ padding: '10px 8px' }}>Assign RBAC Role</th>
              </tr>
            </thead>
            <tbody>
              {slice.users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 8px' }}>
                    <div style={{ fontWeight: 600 }}>{u.fullName}</div>
                    <div className="muted mono" style={{ fontSize: 11.5 }}>{u.email}</div>
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    <Badge
                      tone={
                        u.role === 'admin'
                          ? 'danger'
                          : u.role === 'manager'
                            ? 'warning'
                            : 'info'
                      }
                    >
                      {ROLE_LABELS[u.role]}
                    </Badge>
                  </td>
                  <td style={{ padding: '10px 8px', textTransform: 'capitalize' }}>
                    {u.riskTolerance}
                  </td>
                  <td className="mono" style={{ padding: '10px 8px' }}>
                    {formatCurrency(u.investmentBudget)}
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    <select
                      className="select"
                      aria-label={`Role for ${u.email}`}
                      value={u.role}
                      disabled={slice.mutationStatus === 'loading'}
                      onChange={(e) =>
                        handleRoleChange(u.id, e.target.value as UserRole)
                      }
                    >
                      <option value="admin">Administrator</option>
                      <option value="manager">Risk Manager</option>
                      <option value="user">Investor</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
