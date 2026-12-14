import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

export type ThemeMode = 'light' | 'dark';
export type DensityMode = 'comfortable' | 'compact';

interface ThemeState {
  theme: ThemeMode;
  density: DensityMode;
}

interface ThemeActions {
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setDensity: (density: DensityMode) => void;
}

// Separate state and dispatch contexts prevent action-only consumers from re-rendering.
const ThemeStateContext = createContext<ThemeState | null>(null);
const ThemeActionsContext = createContext<ThemeActions | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useLocalStorage<ThemeMode>(
    'finrisk.theme',
    'light',
  );
  const [density, setDensity] = useLocalStorage<DensityMode>(
    'finrisk.density',
    'comfortable',
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
  }, [density]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, [setTheme]);

  const stateValue = useMemo<ThemeState>(
    () => ({ theme, density }),
    [theme, density],
  );

  const actionsValue = useMemo<ThemeActions>(
    () => ({ toggleTheme, setTheme, setDensity }),
    [toggleTheme, setTheme, setDensity],
  );

  return (
    <ThemeStateContext.Provider value={stateValue}>
      <ThemeActionsContext.Provider value={actionsValue}>
        {children}
      </ThemeActionsContext.Provider>
    </ThemeStateContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useThemeState(): ThemeState {
  const ctx = useContext(ThemeStateContext);
  if (!ctx) {
    throw new Error('useThemeState must be used within ThemeProvider');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useThemeActions(): ThemeActions {
  const ctx = useContext(ThemeActionsContext);
  if (!ctx) {
    throw new Error('useThemeActions must be used within ThemeProvider');
  }
  return ctx;
}
