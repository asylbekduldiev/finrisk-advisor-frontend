import {
  API_BASE_URL,
  Badge,
  Button,
  Card,
  type DensityMode,
  type NetworkMode,
  type ThemeMode,
} from '@shared';
import type { AlertPreferences } from '../model/types';

interface SettingsPanelViewProps {
  theme: ThemeMode;
  density: DensityMode;
  networkMode: NetworkMode;
  preferences: AlertPreferences;
  onSetTheme: (theme: ThemeMode) => void;
  onSetDensity: (density: DensityMode) => void;
  onChangeNetworkMode: (mode: NetworkMode) => void;
  onTogglePreference: (key: keyof AlertPreferences) => void;
}

export function SettingsPanelView({
  theme,
  density,
  networkMode,
  preferences,
  onSetTheme,
  onSetDensity,
  onChangeNetworkMode,
  onTogglePreference,
}: SettingsPanelViewProps) {
  return (
    <Card
      title="Workspace Settings & API Simulator"
      subtitle="Split ThemeContext controls appearance; NetworkContext simulates async latency and 503 outages."
    >
      <div className="stack-md">
        <div
          style={{
            padding: '8px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface-subtle)',
            fontSize: 12,
          }}
        >
          <span className="muted">FastAPI Endpoint: </span>
          <span className="mono">{API_BASE_URL}</span>
        </div>

        <div className="stack-sm">
          <strong style={{ fontSize: 13 }}>Theme Mode</strong>
          <div className="row-gap">
            <Button
              size="sm"
              variant={theme === 'light' ? 'primary' : 'secondary'}
              onClick={() => onSetTheme('light')}
            >
              Light
            </Button>
            <Button
              size="sm"
              variant={theme === 'dark' ? 'primary' : 'secondary'}
              onClick={() => onSetTheme('dark')}
            >
              Dark
            </Button>
          </div>
        </div>

        <div className="stack-sm">
          <strong style={{ fontSize: 13 }}>Interface Density</strong>
          <div className="row-gap">
            <Button
              size="sm"
              variant={density === 'comfortable' ? 'primary' : 'secondary'}
              onClick={() => onSetDensity('comfortable')}
            >
              Comfortable
            </Button>
            <Button
              size="sm"
              variant={density === 'compact' ? 'primary' : 'secondary'}
              onClick={() => onSetDensity('compact')}
            >
              Compact
            </Button>
          </div>
        </div>

        <div className="stack-sm">
          <div className="row-between">
            <strong style={{ fontSize: 13 }}>Async Network Simulator</strong>
            <Badge
              tone={
                networkMode === 'error'
                  ? 'danger'
                  : networkMode === 'slow'
                    ? 'warning'
                    : 'success'
              }
            >
              {networkMode.toUpperCase()}
            </Badge>
          </div>
          <div className="row-gap">
            {(['normal', 'slow', 'error'] as const).map((mode) => (
              <Button
                key={mode}
                size="sm"
                variant={networkMode === mode ? 'primary' : 'secondary'}
                onClick={() => onChangeNetworkMode(mode)}
              >
                {mode === 'normal'
                  ? 'Normal'
                  : mode === 'slow'
                    ? 'Slow (1.35s)'
                    : 'Error (503)'}
              </Button>
            ))}
          </div>
        </div>

        <div className="stack-sm">
          <strong style={{ fontSize: 13 }}>Alert Subscriptions</strong>
          {(
            [
              ['riskCeilingAlerts', 'Fiduciary Risk Ceiling Changes'],
              ['portfolioActionAlerts', 'Portfolio Allocations & 5-Star Ratings'],
              ['cfCacheTelemetryAlerts', 'CF Similarity Cache Rebuilds'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="row-between"
              style={{
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface-subtle)',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={preferences[key]}
                onChange={() => onTogglePreference(key)}
              />
            </label>
          ))}
        </div>
      </div>
    </Card>
  );
}
