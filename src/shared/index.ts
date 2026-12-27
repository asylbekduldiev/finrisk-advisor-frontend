export {
  Card,
  Badge,
  Button,
  ErrorBanner,
  EmptyState,
  Skeleton,
  Modal,
} from './components/Primitives';
export type { BadgeTone, ButtonVariant } from './components/Primitives';

export { useDebounce } from './hooks/useDebounce';
export { useLocalStorage } from './hooks/useLocalStorage';
export { useOnlineStatus } from './hooks/useOnlineStatus';

export {
  API_BASE_URL,
  httpRequest,
  HttpClientError,
  isSimulatedOrAbortError,
  setNetworkMode,
  getNetworkMode,
  getAuthToken,
  setAuthToken,
  delay,
} from './api/httpClient';

export {
  formatRelativeTime,
  formatCurrency,
  formatPercent,
  getInitials,
} from './utils/format';

export { domainEvents } from './events/domainEvents';
export type {
  InteractionRecordedEvent,
  RiskProfileUpdatedEvent,
  CacheRebuiltEvent,
  WorkflowTaskCreatedEvent,
  WorkflowTaskStatusChangedEvent,
} from './events/domainEvents';

export {
  ThemeProvider,
  useThemeState,
  useThemeActions,
} from './context/ThemeContext';
export type { ThemeMode, DensityMode } from './context/ThemeContext';

export { NetworkProvider, useNetworkMode } from './context/NetworkContext';

export {
  RISK_CEILINGS,
  ROLE_LABELS,
  RBAC_PERMISSION_MATRIX,
} from './types/common';
export type {
  AsyncStatus,
  NetworkMode,
  DataOrigin,
  RiskTolerance,
  UserRole,
  RolePermissionSpec,
  ApiError,
} from './types/common';
