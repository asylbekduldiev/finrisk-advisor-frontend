import { NavLink, Outlet } from 'react-router-dom';
import { ShieldCheck, Users, Database } from 'lucide-react';
import { Badge } from '@shared';

/**
 * Nested Administrator Sub-Layout (`/admin/*`).
 * Protected by `<RequireRole allowedRoles={['admin']} />` in App.tsx.
 */
export function AdminLayoutContainer() {
  return (
    <div className="stack-md">
      <div className="row-between">
        <div>
          <div className="row-gap">
            <ShieldCheck size={20} color="var(--danger-solid)" />
            <h1 style={{ margin: 0, fontSize: 21, letterSpacing: '-0.02em' }}>
              RBAC Governance &amp; System Administration
            </h1>
            <Badge tone="danger">ADMIN ONLY</Badge>
          </div>
          <p className="muted" style={{ margin: '3px 0 0' }}>
            Nested protected routes (<code className="mono">/admin/users</code> &amp;{' '}
            <code className="mono">/admin/audit</code>) backed by Azure Cosmos DB &amp; FastAPI RBAC guards
          </p>
        </div>

        <nav className="segmented-control" aria-label="Admin sections">
          <NavLink
            to="/admin/users"
            className={({ isActive }) => `segmented-btn ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Users size={13} /> Users &amp; Roles
          </NavLink>
          <NavLink
            to="/admin/audit"
            className={({ isActive }) => `segmented-btn ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Database size={13} /> Cosmos DB &amp; RBAC Audit
          </NavLink>
        </nav>
      </div>

      <Outlet />
    </div>
  );
}
