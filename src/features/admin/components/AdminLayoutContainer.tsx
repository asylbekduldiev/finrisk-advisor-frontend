import { NavLink, Outlet } from 'react-router-dom';
import { ShieldCheck, Users, Database } from 'lucide-react';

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
              Workspace Administration
            </h1>
          </div>
          <p className="muted" style={{ margin: '3px 0 0' }}>
            Manage team members, role permissions, and platform data overview
          </p>
        </div>

        <nav className="segmented-control" aria-label="Admin sections">
          <NavLink
            to="/admin/users"
            className={({ isActive }) => `segmented-btn ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Users size={13} /> Members &amp; Roles
          </NavLink>
          <NavLink
            to="/admin/audit"
            className={({ isActive }) => `segmented-btn ${isActive ? 'active' : ''}`}
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Database size={13} /> Platform &amp; Access Policy
          </NavLink>
        </nav>
      </div>

      <Outlet />
    </div>
  );
}
