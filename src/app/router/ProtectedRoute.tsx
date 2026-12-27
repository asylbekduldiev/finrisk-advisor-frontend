import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@features/auth';
import { Skeleton, type UserRole } from '@shared';

/**
 * Protected Route Guard #1: Authentication Boundary.
 * Redirects unauthenticated visitors to `/login` while preserving the attempted
 * destination in `location.state.from` so deep links resume seamlessly after sign-in.
 */
export function RequireAuth({ children }: { children?: ReactNode }) {
  const { isAuthenticated, hydrating } = useAuth();
  const location = useLocation();

  if (hydrating) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
        }}
      >
        <div className="card stack-md" style={{ width: '100%', maxWidth: 380 }}>
          <Skeleton height={22} width="60%" />
          <Skeleton height={16} width="85%" />
          <Skeleton height={44} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

/**
 * Protected Route Guard #2: Role-Based Access Control (RBAC).
 * Verifies the authenticated user's role against `allowedRoles` (`admin`, `manager`, `user`).
 * Unauthorized attempts redirect to `/unauthorized` with diagnostic RBAC context.
 */
export function RequireRole({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children?: ReactNode;
}) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to="/unauthorized"
        replace
        state={{
          attemptedPath: `${location.pathname}${location.search}`,
          currentRole: user.role,
          requiredRoles: allowedRoles,
        }}
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
