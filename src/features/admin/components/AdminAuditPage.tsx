import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { RefreshCw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  RBAC_PERMISSION_MATRIX,
  ROLE_LABELS,
  Skeleton,
} from '@shared';
import {
  clearAdminError,
  fetchAdminAuditAsync,
  selectAdminSlice,
} from '../model/adminSlice';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

export function AdminAuditPage() {
  const dispatch = useDispatch<AnyDispatch>();
  const slice = useSelector(selectAdminSlice);

  useEffect(() => {
    const p = dispatch(fetchAdminAuditAsync());
    return () => p.abort();
  }, [dispatch]);

  const audit = slice.audit;

  return (
    <div className="stack-md">
      {slice.error && (
        <ErrorBanner
          title="Audit Telemetry Error"
          message={slice.error}
          onRetry={() => {
            dispatch(clearAdminError());
            void dispatch(fetchAdminAuditAsync());
          }}
        />
      )}

      {slice.auditStatus === 'loading' && !audit ? (
        <Card title="Loading platform overview...">
          <div className="stack-sm">
            <Skeleton height={54} />
            <Skeleton height={160} />
          </div>
        </Card>
      ) : audit ? (
        <>
          <div className="grid-4">
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>Database Engine</div>
              <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>
                {audit.database.provider}
              </div>
              <Badge tone={audit.database.mode === 'live-persistent' ? 'success' : 'warning'}>
                {audit.database.mode === 'live-persistent' ? 'Connected' : 'Fallback'}
              </Badge>
            </Card>
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>Market Universe</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: 'var(--accent-text)' }}>
                {audit.collections.screener_instruments.toLocaleString()}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>Tracked instruments</div>
            </Card>
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>Registered Members</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
                {audit.collections.users}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>
                {audit.roleDistribution.admin} admin · {audit.roleDistribution.manager} mgr · {audit.roleDistribution.user} investor
              </div>
            </Card>
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>Recorded Activity</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
                {audit.collections.interactions} / {audit.collections.items}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>Portfolio events &amp; core assets</div>
            </Card>
          </div>
        </>
      ) : null}

      <Card
        title="Workspace Access Policy"
        actions={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => dispatch(fetchAdminAuditAsync())}
            disabled={slice.auditStatus === 'loading'}
          >
            <RefreshCw size={13} /> Refresh
          </Button>
        }
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                <th style={{ padding: '9px 8px' }}>Route Pattern</th>
                <th style={{ padding: '9px 8px' }}>Module</th>
                <th style={{ padding: '9px 8px' }}>Allowed Roles</th>
                <th style={{ padding: '9px 8px' }}>Scope</th>
              </tr>
            </thead>
            <tbody>
              {RBAC_PERMISSION_MATRIX.map((row) => (
                <tr key={row.route} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td className="mono" style={{ padding: '9px 8px', fontSize: 12 }}>
                    {row.route}
                  </td>
                  <td style={{ padding: '9px 8px', fontWeight: 600 }}>{row.label}</td>
                  <td style={{ padding: '9px 8px' }}>
                    <div className="row-gap" style={{ gap: 5, flexWrap: 'wrap' }}>
                      {row.allowedRoles.map((r) => (
                        <Badge
                          key={r}
                          tone={r === 'admin' ? 'danger' : r === 'manager' ? 'warning' : 'info'}
                        >
                          {ROLE_LABELS[r]}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="muted" style={{ padding: '9px 8px', fontSize: 12 }}>
                    {row.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
