import { useState } from 'react';
import { Badge, Card, formatCurrency } from '@shared';
import type { PortfolioHolding } from '../model/types';

interface FrontierScatterChartViewProps {
  holdings: PortfolioHolding[];
  ceiling: number;
}

/**
 * Pure Presentational Interactive Risk-Return Efficient Frontier Scatter Plot.
 * Plots Neural Ensemble Risk (X-axis) against Forecast Sharpe Ratio (Y-axis)
 * with shaded fiduciary safety zone and interactive asset inspection.
 */
export function FrontierScatterChartView({
  holdings,
  ceiling,
}: FrontierScatterChartViewProps) {
  const [activeTicker, setActiveTicker] = useState<string | null>(
    holdings[0]?.ticker ?? null,
  );

  const width = 540;
  const height = 240;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxSharpe = Math.max(
    2.2,
    ...holdings.map((h) => h.sharpeRatio + 0.25),
  );

  const xForRisk = (r: number) => padL + Math.min(1, Math.max(0, r)) * plotW;
  const yForSharpe = (s: number) =>
    padT + plotH - (Math.min(maxSharpe, Math.max(0, s)) / maxSharpe) * plotH;

  const ceilingX = xForRisk(ceiling);
  const selected =
    holdings.find((h) => h.ticker === activeTicker) ?? holdings[0] ?? null;

  return (
    <Card
      title="Risk-Return Efficient Frontier (Interactive Scatter)"
      subtitle="Click or hover any position to inspect R_pred vs. Sharpe Ratio against your Fiduciary Risk Ceiling"
      actions={
        selected && (
          <Badge
            tone={selected.predictedRiskScore <= ceiling ? 'success' : 'danger'}
          >
            {selected.ticker}: R_pred {selected.predictedRiskScore.toFixed(2)} ·
            Sharpe {selected.sharpeRatio.toFixed(2)}
          </Badge>
        )
      }
    >
      <div className="stack-sm">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          role="img"
          aria-label="Efficient Frontier Risk vs Sharpe Scatter Plot"
          style={{ display: 'block' }}
        >
          {/* Shaded safe zone */}
          <rect
            x={padL}
            y={padT}
            width={Math.max(0, ceilingX - padL)}
            height={plotH}
            fill="rgba(16, 185, 129, 0.08)"
          />
          {/* Shaded blocked zone */}
          <rect
            x={ceilingX}
            y={padT}
            width={Math.max(0, padL + plotW - ceilingX)}
            height={plotH}
            fill="rgba(239, 68, 68, 0.08)"
          />

          {/* Horizontal Sharpe grid */}
          {[0.5, 1.0, 1.5, 2.0].map((s) => {
            const y = yForSharpe(s);
            return (
              <g key={s}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--text-muted)"
                >
                  {s.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Vertical Risk ticks */}
          {[0, 0.25, 0.5, 0.75, 1.0].map((r) => {
            const x = xForRisk(r);
            return (
              <g key={r}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 4"
                />
                <text
                  x={x}
                  y={height - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--text-muted)"
                >
                  {r.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Ceiling boundary line */}
          <line
            x1={ceilingX}
            y1={padT}
            x2={ceilingX}
            y2={padT + plotH}
            stroke="var(--danger-solid)"
            strokeWidth="1.8"
            strokeDasharray="5 4"
          />
          <text
            x={Math.min(width - padR - 4, ceilingX + 6)}
            y={padT + 14}
            fontSize="10"
            fontWeight="700"
            fill="var(--danger-solid)"
          >
            Ceiling {ceiling.toFixed(2)}
          </text>

          {/* Holding bubbles */}
          {holdings.map((h) => {
            const cx = xForRisk(h.predictedRiskScore);
            const cy = yForSharpe(h.sharpeRatio);
            const r = Math.min(18, Math.max(8, Math.sqrt(h.totalAllocatedUsd) / 7));
            const isSelected = selected?.ticker === h.ticker;
            const exceeds = h.predictedRiskScore > ceiling;
            return (
              <g
                key={h.ticker}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setActiveTicker(h.ticker)}
                onClick={() => setActiveTicker(h.ticker)}
              >
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r + 5}
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="2"
                    opacity="0.7"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={exceeds ? 'var(--danger-solid)' : 'var(--accent-primary)'}
                  fillOpacity={isSelected ? 0.95 : 0.72}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <text
                  x={cx}
                  y={cy - r - 5}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                >
                  {h.ticker}
                </text>
              </g>
            );
          })}

          <text
            x={padL + plotW / 2}
            y={height - 1}
            textAnchor="middle"
            fontSize="10"
            fill="var(--text-muted)"
          >
            Predicted Neural Ensemble Risk Score (R_pred) →
          </text>
        </svg>

        {selected && (
          <div
            className="row-between"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface-subtle)',
              fontSize: 12.5,
            }}
          >
            <div>
              <strong className="mono">{selected.ticker}</strong> ·{' '}
              <span>{selected.name}</span>{' '}
              <span className="muted">({selected.sector})</span>
            </div>
            <div className="row-gap tabular">
              <span>Allocated: {formatCurrency(selected.totalAllocatedUsd)}</span>
              <span>·</span>
              <span>Shares: {selected.shares}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
