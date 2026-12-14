export type AlertSeverity = 'info' | 'success' | 'warning';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  sourceFeature: 'recommendations' | 'projects' | 'analytics' | 'auth' | 'system';
  severity: AlertSeverity;
  read: boolean;
  createdAt: string;
}

export interface AlertPreferences {
  riskCeilingAlerts: boolean;
  portfolioActionAlerts: boolean;
  cfCacheTelemetryAlerts: boolean;
}
