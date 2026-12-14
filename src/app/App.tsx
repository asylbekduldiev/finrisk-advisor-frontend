import { Provider as ReduxProvider } from 'react-redux';
import { AuthGateContainer, AuthProvider, useAuth } from '@features/auth';
import { NetworkProvider, Skeleton, ThemeProvider } from '@shared';
import { AppShell } from './AppShell';
import { store } from './store/store';

function AuthenticatedRouter() {
  const { isAuthenticated, hydrating } = useAuth();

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

  return isAuthenticated ? <AppShell /> : <AuthGateContainer />;
}

/**
 * Application Composition Root.
 * Enforces an explicit Auth Gate before granting access to the 5-module workspace.
 */
export function App() {
  return (
    <ReduxProvider store={store}>
      <ThemeProvider>
        <NetworkProvider>
          <AuthProvider>
            <AuthenticatedRouter />
          </AuthProvider>
        </NetworkProvider>
      </ThemeProvider>
    </ReduxProvider>
  );
}
