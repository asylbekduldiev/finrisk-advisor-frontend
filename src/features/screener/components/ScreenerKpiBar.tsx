import { memo } from 'react';
import { Activity } from 'lucide-react';
import { Card } from '@shared';
import type { ScreenerSummaryMetrics } from '../model/types';

interface ScreenerKpiBarProps {
  summary: ScreenerSummaryMetrics;
  watchlistSize: number;
}

export const ScreenerKpiBar = memo(function ScreenerKpiBar({
  summary,
  watchlistSize,
}: ScreenerKpiBarProps) {
  return (
    <section className="grid-kpi">
      <Card className="kpi-card">
        <div className="profiler-hud-label">Matched Instruments</div>
        <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
          {summary.count.toLocaleString()} / 2,500
        </div>
        <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
          Watchlisted: {watchlistSize} · Virtualized Window
        </div>
      </Card>
      <Card className="kpi-card">
        <div className="profiler-hud-label">Mean Neural Risk (R_pred)</div>
        <div
          className="tabular"
          style={{
            fontSize: 24,
            fontWeight: 800,
            marginTop: 6,
            color: 'var(--accent-primary)',
          }}
        >
          {summary.avgRisk.toFixed(3)}
        </div>
        <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
          Avg VaR 95%: {summary.avgVar95}% · Sharpe {summary.avgSharpe}
        </div>
      </Card>
      <Card className="kpi-card">
        <div className="profiler-hud-label">Fiduciary Eligible (≤0.28)</div>
        <div
          className="tabular"
          style={{
            fontSize: 24,
            fontWeight: 800,
            marginTop: 6,
            color: 'var(--success-text)',
          }}
        >
          {summary.conservativeEligible.toLocaleString()}
        </div>
        <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
          Moderate (≤0.58): {summary.moderateEligible.toLocaleString()}
        </div>
      </Card>
      <Card className="kpi-card">
        <div className="profiler-hud-label">Monte Carlo Stress Index</div>
        <div
          className="tabular"
          style={{
            fontSize: 24,
            fontWeight: 800,
            marginTop: 6,
            color: 'var(--warning-text)',
          }}
        >
          <Activity size={17} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          {summary.stressIndex}
        </div>
        <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
          High-Risk Flagged: {summary.highRiskFlagged.toLocaleString()}
        </div>
      </Card>
    </section>
  );
});
