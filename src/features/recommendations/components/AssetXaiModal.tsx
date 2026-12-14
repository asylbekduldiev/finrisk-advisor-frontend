import { Badge, Button, Modal, formatCurrency, formatPercent } from '@shared';
import type { FinancialAsset } from '../model/types';

interface AssetXaiModalProps {
  asset: FinancialAsset | null;
  submitting: boolean;
  onClose: () => void;
  onAddToPortfolio: (asset: FinancialAsset, amountUsd: number) => void;
  onRateAsset: (asset: FinancialAsset, rating: number) => void;
}

/**
 * Pure Presentational Explainable AI (XAI) Risk Inspection Modal.
 * Renders LSTM + FinBERT + XGBoost breakdown bars and historical price SVG curve.
 */
export function AssetXaiModal({
  asset,
  submitting,
  onClose,
  onAddToPortfolio,
  onRateAsset,
}: AssetXaiModalProps) {
  if (!asset) return null;

  const { riskMetrics, historicalPrices } = asset;
  const breakdown = [
    {
      label: 'LSTM Technical Volatility',
      value: riskMetrics.riskBreakdown.lstmTechnicalVolatility,
      color: 'var(--accent-primary)',
    },
    {
      label: 'FinBERT Transformer NLP Sentiment',
      value: riskMetrics.riskBreakdown.transformerNlpSentiment,
      color: 'var(--warning-solid)',
    },
    {
      label: 'XGBoost Financial Fundamentals',
      value: riskMetrics.riskBreakdown.xgboostFundamentals,
      color: 'var(--success-solid)',
    },
  ];

  const prices = historicalPrices.map((p) => p.price);
  const minP = prices.length ? Math.min(...prices) : 0;
  const maxP = prices.length ? Math.max(...prices) : 100;
  const span = Math.max(1, maxP - minP);
  const points = historicalPrices
    .map((pt, i) => {
      const x =
        historicalPrices.length > 1
          ? 16 + (i / (historicalPrices.length - 1)) * 428
          : 230;
      const y = 104 - ((pt.price - minP) / span) * 84;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <Modal
      open={Boolean(asset)}
      title={`${asset.ticker} — ${asset.name} (XAI Risk Breakdown)`}
      onClose={onClose}
    >
      <div className="stack-md">
        <div className="row-between">
          <div className="row-gap">
            <Badge tone="info">{asset.sector}</Badge>
            <Badge tone="neutral">{asset.category.toUpperCase()}</Badge>
            <Badge
              tone={
                riskMetrics.predictedRiskScore <= 0.28
                  ? 'success'
                  : riskMetrics.predictedRiskScore <= 0.58
                    ? 'warning'
                    : 'danger'
              }
            >
              R_pred: {riskMetrics.predictedRiskScore.toFixed(2)}
            </Badge>
          </div>
          <strong style={{ fontSize: 18 }}>
            {formatCurrency(asset.price, asset.currency)}
          </strong>
        </div>

        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          {asset.description}
        </p>

        <div className="stack-sm">
          <strong style={{ fontSize: 13 }}>
            Neural Ensemble Risk Decomposition (Confidence:{' '}
            {formatPercent(riskMetrics.ensembleConfidence)})
          </strong>
          {breakdown.map((item) => (
            <div key={item.label}>
              <div className="row-between" style={{ fontSize: 12, marginBottom: 4 }}>
                <span>{item.label}</span>
                <span className="mono">{item.value.toFixed(2)}</span>
              </div>
              <div
                style={{
                  height: 7,
                  borderRadius: 99,
                  background: 'var(--bg-surface-subtle)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, item.value * 100)}%`,
                    height: '100%',
                    background: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {historicalPrices.length > 1 && (
          <div className="stack-sm">
            <strong style={{ fontSize: 13 }}>Historical Price Trajectory</strong>
            <svg
              viewBox="0 0 460 124"
              width="100%"
              role="img"
              aria-label={`${asset.ticker} historical price chart`}
              style={{
                background: 'var(--bg-surface-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <polyline
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="2.5"
                points={points}
              />
              {historicalPrices.map((pt, i) => {
                const x = 16 + (i / (historicalPrices.length - 1)) * 428;
                const y = 104 - ((pt.price - minP) / span) * 84;
                return (
                  <circle
                    key={pt.date}
                    cx={x}
                    cy={y}
                    r="3.2"
                    fill="var(--accent-primary)"
                  />
                );
              })}
            </svg>
          </div>
        )}

        {asset.verdict && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface-subtle)',
              fontSize: 12.5,
            }}
          >
            <strong>Fiduciary Verdict:</strong> {asset.verdict}
          </div>
        )}

        <div className="row-between" style={{ marginTop: 4 }}>
          <div className="row-gap">
            <Button
              size="sm"
              variant="secondary"
              disabled={submitting}
              onClick={() => onRateAsset(asset, 5)}
            >
              ★ Rate 5/5
            </Button>
          </div>
          <div className="row-gap">
            <Button
              size="sm"
              disabled={submitting}
              onClick={() => onAddToPortfolio(asset, 5000)}
            >
              {submitting ? 'Allocating...' : '+ Allocate $5,000'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
