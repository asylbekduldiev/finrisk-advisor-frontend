import { Badge, Card, formatCurrency } from '@shared';
import type { CfMatrixStats, PortfolioHolding } from '../model/types';

interface SectorAllocationViewProps {
  sectorBreakdown: { sector: string; usd: number; sharePct: number }[];
  holdings: PortfolioHolding[];
  matrixStats: CfMatrixStats;
}

const COLORS = [
  'var(--accent-primary)',
  'var(--success-solid)',
  'var(--warning-solid)',
  'var(--info-solid)',
  'var(--danger-solid)',
];

/**
 * Pure Presentational SVG Sector Donut Chart + Collaborative Filtering Matrix Telemetry.
 */
export function SectorAllocationView({
  sectorBreakdown,
  holdings,
  matrixStats,
}: SectorAllocationViewProps) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = sectorBreakdown.reduce<
    { sector: string; len: number; offset: number; color: string }[]
  >((acc, item, idx) => {
    const prevOffset =
      acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].len : 0;
    const len = (item.sharePct / 100) * circumference;
    acc.push({
      sector: item.sector,
      len,
      offset: prevOffset,
      color: COLORS[idx % COLORS.length],
    });
    return acc;
  }, []);

  return (
    <Card
      title="Portfolio Sector Exposure & CF Engine Telemetry"
      subtitle="Live holdings allocation + MongoDB interaction matrix sparsity"
    >
      <div className="grid-2" style={{ alignItems: 'center' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <svg
            width="156"
            height="156"
            viewBox="0 0 156 156"
            role="img"
            aria-label="Sector Allocation Donut Chart"
          >
            <g transform="rotate(-90 78 78)">
              {segments.map((seg) => (
                <circle
                  key={seg.sector}
                  cx="78"
                  cy="78"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${seg.len} ${circumference}`}
                  strokeDashoffset={-seg.offset}
                />
              ))}
            </g>
            <text
              x="78"
              y="74"
              textAnchor="middle"
              fontSize="20"
              fontWeight="700"
              fill="var(--text-primary)"
            >
              {holdings.length}
            </text>
            <text
              x="78"
              y="92"
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-muted)"
            >
              Positions
            </text>
          </svg>

          <div className="row-gap" style={{ justifyContent: 'center' }}>
            {sectorBreakdown.map((item) => (
              <Badge key={item.sector} tone="neutral">
                {item.sector}: {item.sharePct.toFixed(0)}%
              </Badge>
            ))}
          </div>
        </div>

        <div className="stack-sm">
          {sectorBreakdown.map((item) => (
            <div
              key={item.sector}
              style={{
                padding: '9px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface-subtle)',
              }}
            >
              <div className="row-between" style={{ fontSize: 12.5, marginBottom: 4 }}>
                <strong>{item.sector}</strong>
                <span className="mono">{formatCurrency(item.usd)}</span>
              </div>
              <div
                style={{
                  height: 6,
                  borderRadius: 99,
                  background: 'var(--border-subtle)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${item.sharePct}%`,
                    height: '100%',
                    background: 'var(--accent-primary)',
                  }}
                />
              </div>
            </div>
          ))}

          <div
            style={{
              padding: '9px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              fontSize: 12,
            }}
            className="row-between"
          >
            <span className="muted">CF Matrix Sparsity / Avg Rating</span>
            <strong className="mono">
              {matrixStats.matrixSparsityPercent.toFixed(1)}% ·{' '}
              {matrixStats.averageEngagementScore.toFixed(2)}★
            </strong>
          </div>
        </div>
      </div>
    </Card>
  );
}
