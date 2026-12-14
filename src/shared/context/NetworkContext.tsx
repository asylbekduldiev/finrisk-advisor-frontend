import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getNetworkMode, setNetworkMode } from '../api/httpClient';
import type { NetworkMode } from '../types/common';

interface NetworkContextValue {
  networkMode: NetworkMode;
  changeNetworkMode: (mode: NetworkMode) => void;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [networkMode, setModeState] = useState<NetworkMode>(() =>
    getNetworkMode(),
  );

  const changeNetworkMode = useCallback((mode: NetworkMode) => {
    setNetworkMode(mode);
    setModeState(mode);
  }, []);

  const value = useMemo(
    () => ({ networkMode, changeNetworkMode }),
    [networkMode, changeNetworkMode],
  );

  return (
    <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNetworkMode(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) {
    throw new Error('useNetworkMode must be used within NetworkProvider');
  }
  return ctx;
}
