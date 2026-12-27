import { memo, type CSSProperties } from 'react';
import type { ScreenerInstrument } from '../model/types';

export interface ScreenerRowViewProps {
  asset: ScreenerInstrument;
  isWatchlisted: boolean;
  isSelected: boolean;
  onToggleWatchlist: (id: string) => void;
  onInspect: (asset: ScreenerInstrument) => void;
  style?: CSSProperties;
}

/**
 * Memoized row component rendered inside the virtualized market screener viewport.
 */
export const ScreenerRowView = memo(function ScreenerRowView({
  asset,
  isWatchlisted,
  isSelected,
  onToggleWatchlist,
  onInspect,
  style,
}: ScreenerRowViewProps) {

  const tone =
    asset.predictedRiskScore <= 0.28
      ? 'badge-success'
      : asset.predictedRiskScore <= 0.58
        ? 'badge-warning'
        : 'badge-danger';

  const barColor =
    asset.predictedRiskScore <= 0.28
      ? 'var(--success-solid)'
      : asset.predictedRiskScore <= 0.58
        ? 'var(--warning-solid)'
        : 'var(--danger-solid)';

  return (
    <div style={style} className={`screener-row ${isSelected ? 'selected' : ''}`}>
      <button
        type="button"
        className="mono"
        onClick={() => onInspect(asset)}
        style={{
          fontWeight: 700,
          color: 'var(--accent-text)',
          background: 'transparent',
          border: 'none',
          padding: 0,
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        {asset.ticker}
      </button>
      <div
        style={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          fontWeight: 500,
        }}
      >
        {asset.name}
      </div>
      <div>
        <span className="badge badge-info">{asset.sector}</span>
      </div>
      <div className="mono tabular">${asset.price.toFixed(2)}</div>
      <div
        className="mono tabular"
        style={{
          color: asset.changePct >= 0 ? 'var(--success-text)' : 'var(--danger-text)',
          fontWeight: 600,
        }}
      >
        {asset.changePct >= 0 ? '+' : ''}
        {asset.changePct.toFixed(2)}%
      </div>
      <div>
        <span className="screener-risk-bar">
          <span
            style={{
              display: 'block',
              height: '100%',
              width: `${Math.min(100, asset.predictedRiskScore * 100)}%`,
              background: barColor,
            }}
          />
        </span>
        <span className={`badge ${tone} tabular`}>
          {asset.predictedRiskScore.toFixed(2)}
        </span>
      </div>
      <div className="mono tabular">{asset.sharpeRatio.toFixed(2)}</div>
      <div className="mono tabular">{(asset.var95 * 100).toFixed(1)}%</div>
      <div className="row-gap" style={{ flexWrap: 'nowrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${isWatchlisted ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => onToggleWatchlist(asset.id)}
        >
          {isWatchlisted ? '★' : '☆'}
        </button>
        <button
          type="button"
          className="btn btn-sm btn-secondary"
          onClick={() => onInspect(asset)}
        >
          Details
        </button>
      </div>
    </div>
  );
});
