import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { Card } from '@shared';
import type { ScreenerInstrument, ScreenerSummaryMetrics } from '../model/types';

const PIE_COLORS = [
  '#38bdf8', '#818cf8', '#10b981', '#f59e0b', '#f43f5e',
  '#14b8a6', '#a78bfa', '#fb92c4', '#22d3ee', '#84cc16',
];

interface ScreenerChartsViewProps {
  instruments: ScreenerInstrument[];
  summary: ScreenerSummaryMetrics;
}

export function ScreenerChartsView({
  instruments,
  summary,
}: ScreenerChartsViewProps) {
  const scatterSample = instruments.slice(0, 180).map((item) => ({
    ticker: item.ticker,
    risk: item.predictedRiskScore,
    sharpe: item.sharpeRatio,
    cap: Math.min(400, Math.max(20, item.marketCapB)),
  }));

  const riskDist = [
    { tier: 'Conservative (≤0.28)', count: summary.conservativeEligible },
    {
      tier: 'Moderate (0.29–0.58)',
      count: Math.max(0, summary.moderateEligible - summary.conservativeEligible),
    },
    { tier: 'High Risk (>0.58)', count: summary.highRiskFlagged },
  ];

  return (
    <div className="grid-2">
      <Card title="Mean Neural Risk Score by Sector" subtitle="Average predicted risk score across market sectors">
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.sectorStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis
                dataKey="sector"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                interval={0}
                angle={-20}
                textAnchor="end"
                height={52}
              />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} domain={[0, 1]} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="avgRisk" name="Avg R_pred" fill="#38bdf8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Efficient Frontier (180-Asset Sample)" subtitle="Predicted Risk (R_pred) vs. Sharpe Ratio">
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis type="number" dataKey="risk" name="R_pred" domain={[0, 1]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis type="number" dataKey="sharpe" name="Sharpe" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <ZAxis type="number" dataKey="cap" range={[30, 220]} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }} />
              <Scatter name="Instruments" data={scatterSample} fill="#818cf8" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Sector Count Distribution" subtitle="Instrument coverage across 10 financial sectors">
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={summary.sectorStats} dataKey="count" nameKey="sector" cx="50%" cy="50%" outerRadius={86} label={({ sector }) => sector}>
                {summary.sectorStats.map((entry, idx) => (
                  <Cell key={entry.sector} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Fiduciary Risk-Tier Eligibility" subtitle="Conservative / Moderate / High-Risk counts">
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={riskDist}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="tier" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }} />
              <Area type="monotone" dataKey="count" stroke="#10b981" fill="rgba(16, 185, 129, 0.28)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export default ScreenerChartsView;
