import { Provider as ReduxProvider } from 'react-redux';
import { AuthProvider } from '@features/auth';
import { NetworkProvider, ThemeProvider } from '@shared';
import { AppShell } from './AppShell';
import { store } from './store/store';

/**
 * Application Composition Root.
 * Wires global providers in strict dependency order:
 * Redux Store -> ThemeContext -> NetworkSimulator -> AuthContext -> AppShell.
 */
export function App() {
  return (
    <ReduxProvider store={store}>
      <ThemeProvider>
        <NetworkProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </NetworkProvider>
      </ThemeProvider>
    </ReduxProvider>
  );
}
