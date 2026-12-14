import { Badge, Card, formatCurrency, formatPercent } from '@shared';
import type { CfMatrixStats, PortfolioSummary } from '../model/types';

interface RiskKpiGridViewProps {
  portfolio: PortfolioSummary;
  matrixStats: CfMatrixStats;
  ceiling: number;
  withinCeiling: boolean;
  utilizationRatio: number;
  liveEventsApplied: number;
}

export function RiskKpiGridView({
  portfolio,
  matrixStats,
  ceiling,
  withinCeiling,
  utilizationRatio,
  liveEventsApplied,
}: RiskKpiGridViewProps) {
  const cards = [
    {
      label: 'Weighted Portfolio Risk (R_pred)',
      value: portfolio.portfolioRiskScore.toFixed(2),
      detail: `Fiduciary ceiling ≤ ${ceiling.toFixed(2)} (${portfolio.riskTolerance})`,
      tone: withinCeiling ? ('success' as const) : ('danger' as const),
      badge: withinCeiling ? 'Within Ceiling' : 'Breach Alert',
    },
    {
      label: 'Allocated Capital',
      value: formatCurrency(portfolio.totalInvestedUsd),
      detail: `${formatPercent(utilizationRatio)} of ${formatCurrency(portfolio.investmentBudget)} budget`,
      tone: 'info' as const,
      badge: `${portfolio.holdingsCount} Holdings`,
    },
    {
      label: 'Available Liquidity',
      value: formatCurrency(portfolio.remainingCashUsd),
      detail:
        liveEventsApplied > 0
          ? `${liveEventsApplied} live domain event(s) synced`
          : 'Ready for allocation',
      tone: liveEventsApplied > 0 ? ('success' as const) : ('neutral' as const),
      badge: liveEventsApplied > 0 ? 'Live Sync' : 'Cash Reserve',
    },
    {
      label: 'CF Similarity Matrix',
      value: `${matrixStats.totalInteractionCells} cells`,
      detail: `Density ${matrixStats.matrixDensityPercent.toFixed(1)}% · ${matrixStats.cachedItemPairs} cached pairs`,
      tone: 'info' as const,
      badge: matrixStats.cacheStatus,
    },
  ];

  return (
    <div className="grid-kpi">
      {cards.map((item) => (
        <Card key={item.label} className="kpi-card">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <span className="muted" style={{ fontWeight: 500, fontSize: 12.5 }}>
              {item.label}
            </span>
            <Badge tone={item.tone}>{item.badge}</Badge>
          </div>
          <div
            className="tabular"
            style={{ fontSize: 27, fontWeight: 800, letterSpacing: '-0.025em' }}
          >
            {item.value}
          </div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            {item.detail}
          </div>
        </Card>
      ))}
    </div>
  );
}
