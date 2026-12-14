import { Card } from '@shared';
import type { PortfolioHolding } from '../model/types';

interface HoldingsRiskChartViewProps {
  holdings: PortfolioHolding[];
  ceiling: number;
}

/**
 * Pure Presentational SVG Bar Chart comparing each holding's Neural Ensemble
 * Risk Score (R_pred) against the active Fiduciary Risk Ceiling threshold.
 */
export function HoldingsRiskChartView({
  holdings,
  ceiling,
}: HoldingsRiskChartViewProps) {
  const chartHeight = 200;
  const groupWidth = 82;
  const chartWidth = Math.max(440, holdings.length * groupWidth + 56);
  const ceilingY = chartHeight - Math.min(1, ceiling) * (chartHeight - 20) + 8;

  return (
    <Card
      title="Neural Ensemble Risk Forecast vs. Fiduciary Ceiling"
      subtitle="LSTM + FinBERT + XGBoost predicted risk (R_pred) per portfolio holding"
    >
      <div style={{ overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 48}`}
          width="100%"
          role="img"
          aria-label="Holdings Risk Score vs Fiduciary Ceiling"
          style={{ display: 'block', minWidth: 400 }}
        >
          {[0.25, 0.5, 0.75, 1].map((tick) => {
            const y = chartHeight - tick * (chartHeight - 20) + 8;
            return (
              <g key={tick}>
                <line
                  x1={32}
                  y1={y}
                  x2={chartWidth - 10}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 4"
                />
                <text x={2} y={y + 4} fontSize="10" fill="var(--text-muted)">
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Risk ceiling horizontal line */}
          <line
            x1={32}
            y1={ceilingY}
            x2={chartWidth - 10}
            y2={ceilingY}
            stroke="var(--danger-solid)"
            strokeWidth="1.8"
            strokeDasharray="6 4"
          />
          <text
            x={chartWidth - 14}
            y={ceilingY - 5}
            textAnchor="end"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--danger-solid)"
          >
            Ceiling ({ceiling.toFixed(2)})
          </text>

          {holdings.map((h, idx) => {
            const x = 48 + idx * groupWidth;
            const barH = Math.min(1, h.predictedRiskScore) * (chartHeight - 20);
            const exceeds = h.predictedRiskScore > ceiling;
            return (
              <g key={h.ticker}>
                <rect
                  x={x}
                  y={chartHeight - barH + 8}
                  width={38}
                  height={Math.max(4, barH)}
                  rx={5}
                  fill={exceeds ? 'var(--danger-solid)' : 'var(--accent-primary)'}
                />
                <text
                  x={x + 19}
                  y={chartHeight - barH + 2}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="var(--text-secondary)"
                >
                  {h.predictedRiskScore.toFixed(2)}
                </text>
                <text
                  x={x + 19}
                  y={chartHeight + 28}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="var(--text-primary)"
                >
                  {h.ticker}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </Card>
  );
}
