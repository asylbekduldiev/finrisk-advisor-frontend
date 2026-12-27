import { lazy } from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnalyticsDashboardContainer } from '@features/analytics';
import { AuthGateContainer, AuthProvider, useAuth } from '@features/auth';
import { NetworkProvider, ThemeProvider } from '@shared';
import { AppShell } from './AppShell';
import { RequireAuth, RequireRole } from './router/ProtectedRoute';
import { UnauthorizedPage } from './router/UnauthorizedPage';
import { store } from './store/store';

// Route-level Code Splitting strictly via public feature barrels (@features/<name>)
const LazyScreenerContainer = lazy(() =>
  import('@features/screener').then((m) => ({ default: m.ScreenerContainer })),
);
const LazyScreenerDetailContainer = lazy(() =>
  import('@features/screener').then((m) => ({
    default: m.ScreenerDetailContainer,
  })),
);
const LazyRecommendationsContainer = lazy(() =>
  import('@features/recommendations').then((m) => ({
    default: m.RecommendationsContainer,
  })),
);
const LazyProjectsContainer = lazy(() =>
  import('@features/projects').then((m) => ({ default: m.ProjectsContainer })),
);
const LazyProjectDetailContainer = lazy(() =>
  import('@features/projects').then((m) => ({
    default: m.ProjectDetailContainer,
  })),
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
const LazyAdminLayoutContainer = lazy(() =>
  import('@features/admin').then((m) => ({ default: m.AdminLayoutContainer })),
);
const LazyAdminUsersPage = lazy(() =>
  import('@features/admin').then((m) => ({ default: m.AdminUsersPage })),
);
const LazyAdminAuditPage = lazy(() =>
  import('@features/admin').then((m) => ({ default: m.AdminAuditPage })),
);

function DashboardRoute() {
  const { user } = useAuth();
  return (
    <AnalyticsDashboardContainer
      riskTolerance={user?.riskTolerance ?? 'moderate'}
      investmentBudget={user?.investmentBudget ?? 50000}
    />
  );
}

function RecommendationsRoute() {
  const { user } = useAuth();
  return (
    <LazyRecommendationsContainer
      riskTolerance={user?.riskTolerance ?? 'moderate'}
      preferredSectors={user?.preferredSectors ?? ['FinTech', 'Technology', 'Energy']}
    />
  );
}

function ProjectsRoute() {
  const { user } = useAuth();
  return (
    <LazyProjectsContainer
      currentUserName={user?.fullName ?? 'Duldiyev Assylbek'}
    />
  );
}

function DataVizRoute() {
  const { user } = useAuth();
  return (
    <LazyDataVizStudioContainer
      riskTolerance={user?.riskTolerance ?? 'moderate'}
      investmentBudget={user?.investmentBudget ?? 50000}
    />
  );
}

/**
 * Application Composition Root (Assignments 1, 2 & 3).
 * Implements Nested Client-Side Routing, Lazy Feature Routes, Dynamic URL Parameters,
 * Query-String Filter Preservation, and 3-Role RBAC Route Guards (`admin`, `manager`, `user`).
 */
export function App() {
  return (
    <ReduxProvider store={store}>
      <ThemeProvider>
        <NetworkProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Authentication Gate */}
                <Route path="/login" element={<AuthGateContainer />} />

                {/* 403 Unauthorized RBAC Page */}
                <Route
                  path="/unauthorized"
                  element={
                    <RequireAuth>
                      <UnauthorizedPage />
                    </RequireAuth>
                  }
                />

                {/* Protected Shared AppShell Layout with Nested Child Routes */}
                <Route
                  path="/"
                  element={
                    <RequireAuth>
                      <AppShell />
                    </RequireAuth>
                  }
                >
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardRoute />} />
                  <Route path="screener" element={<LazyScreenerContainer />} />
                  <Route
                    path="screener/:instrumentId"
                    element={<LazyScreenerDetailContainer />}
                  />
                  <Route
                    path="recommendations"
                    element={<RecommendationsRoute />}
                  />
                  <Route path="alerts" element={<LazyNotificationsContainer />} />
                  <Route path="profile" element={<LazyAuthContainer />} />

                  {/* Manager & Administrator Protected Routes */}
                  <Route
                    element={<RequireRole allowedRoles={['admin', 'manager']} />}
                  >
                    <Route path="projects" element={<ProjectsRoute />} />
                    <Route
                      path="projects/:projectId"
                      element={<LazyProjectDetailContainer />}
                    />
                    <Route path="visualizations" element={<DataVizRoute />} />
                  </Route>

                  {/* Administrator-Only Nested Sub-Layout & Routes */}
                  <Route element={<RequireRole allowedRoles={['admin']} />}>
                    <Route path="admin" element={<LazyAdminLayoutContainer />}>
                      <Route index element={<Navigate to="/admin/users" replace />} />
                      <Route path="users" element={<LazyAdminUsersPage />} />
                      <Route path="audit" element={<LazyAdminAuditPage />} />
                    </Route>
                  </Route>
                </Route>

                {/* Catch-all fallback */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </NetworkProvider>
      </ThemeProvider>
    </ReduxProvider>
  );
}
