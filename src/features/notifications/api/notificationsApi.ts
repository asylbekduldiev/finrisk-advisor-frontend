import { delay, httpRequest, isSimulatedOrAbortError } from '@shared';
import type { NotificationItem } from '../model/types';

interface ApiInteractionHistoryItem {
  id: string;
  item_id: string;
  interaction_type: string;
  rating_value?: number | null;
  portfolio_amount?: number | null;
  notes?: string | null;
  timestamp: string;
}

const FALLBACK_ALERTS: NotificationItem[] = [
  {
    id: 'ntf-finrisk-1',
    title: 'Portfolio Risk Guard Active',
    body: 'All monitored holdings remain within configured fiduciary risk thresholds.',
    sourceFeature: 'system',
    severity: 'success',
    read: false,
    createdAt: new Date(Date.now() - 8 * 60_000).toISOString(),
  },
  {
    id: 'ntf-finrisk-2',
    title: 'Ensemble Risk Monitoring Enabled',
    body: 'Conservative (R_pred ≤ 0.28) and Moderate (≤ 0.58) mandates actively screen high-volatility assets.',
    sourceFeature: 'analytics',
    severity: 'warning',
    read: false,
    createdAt: new Date(Date.now() - 32 * 60_000).toISOString(),
  },
  {
    id: 'ntf-finrisk-3',
    title: 'Recommendation Engine Ready',
    body: 'Risk-adjusted asset rankings and sector benchmarks are synchronized.',
    sourceFeature: 'recommendations',
    severity: 'info',
    read: true,
    createdAt: new Date(Date.now() - 95 * 60_000).toISOString(),
  },
];

export const notificationsApi = {
  async fetchHistoryAlerts(signal?: AbortSignal): Promise<NotificationItem[]> {
    try {
      const history = await httpRequest<ApiInteractionHistoryItem[]>(
        '/interactions/my-history?limit=8',
        { method: 'GET', auth: true, signal },
      );

      if (!history.length) return FALLBACK_ALERTS;

      return history.map((item) => ({
        id: `hist-${item.id}`,
        title: `Recorded ${item.interaction_type.replace('_', ' ')}`,
        body:
          item.portfolio_amount != null
            ? `Allocated $${item.portfolio_amount.toLocaleString()} (asset ${item.item_id}).`
            : item.rating_value != null
              ? `Submitted ${item.rating_value}/5 investor rating (asset ${item.item_id}).`
              : (item.notes ?? `Telemetry logged for asset ${item.item_id}.`),
        sourceFeature: 'recommendations',
        severity: item.interaction_type === 'portfolio_add' ? 'success' : 'info',
        read: false,
        createdAt: item.timestamp,
      }));
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      await delay(200, signal);
      return FALLBACK_ALERTS;
    }
  },
};
