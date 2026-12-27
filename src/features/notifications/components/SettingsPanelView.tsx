import {
  Button,
  Card,
  type DensityMode,
  type ThemeMode,
} from '@shared';
import type { AlertPreferences } from '../model/types';

interface SettingsPanelViewProps {
  theme: ThemeMode;
  density: DensityMode;
  preferences: AlertPreferences;
  onSetTheme: (theme: ThemeMode) => void;
  onSetDensity: (density: DensityMode) => void;
  onTogglePreference: (key: keyof AlertPreferences) => void;
}

export function SettingsPanelView({
  theme,
  density,
  preferences,
  onSetTheme,
  onSetDensity,
  onTogglePreference,
}: SettingsPanelViewProps) {
  return (
    <Card
      title="Workspace Preferences"
      subtitle="Appearance, layout density, and alert subscriptions"
    >
      <div className="stack-md">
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
          <strong style={{ fontSize: 13 }}>Alert Subscriptions</strong>
          {(
            [
              ['riskCeilingAlerts', 'Risk Limit & Mandate Changes'],
              ['portfolioActionAlerts', 'Portfolio Allocations & Research Updates'],
              ['cfCacheTelemetryAlerts', 'Model Recalculation Events'],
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
