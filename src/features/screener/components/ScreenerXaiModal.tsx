import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Modal } from '@shared';
import type { ScreenerInstrument } from '../model/types';

interface ScreenerXaiModalProps {
  asset: ScreenerInstrument;
  onClose: () => void;
}

export function ScreenerXaiModal({ asset, onClose }: ScreenerXaiModalProps) {
  const radarData = [
    { factor: 'LSTM Vol', score: asset.lstmVol },
    { factor: 'FinBERT NLP', score: asset.finbertSentiment },
    { factor: 'XGBoost Fund', score: asset.xgboostFund },
    { factor: 'Beta Norm', score: Math.min(1, asset.beta / 2.5) },
    { factor: 'VaR 95%', score: Math.min(1, asset.var95 * 6) },
  ];

  return (
    <Modal open title={`${asset.ticker} — ${asset.name} (XAI Deep Dive)`} onClose={onClose}>
      <div className="stack-md">
        <div className="row-between">
          <div className="row-gap">
            <Badge tone="info">{asset.sector}</Badge>
            <Badge tone="neutral">{asset.exchange}</Badge>
            <Badge tone={asset.predictedRiskScore <= 0.28 ? 'success' : asset.predictedRiskScore <= 0.58 ? 'warning' : 'danger'}>
              R_pred {asset.predictedRiskScore.toFixed(2)}
            </Badge>
          </div>
          <strong className="mono">${asset.price.toFixed(2)}</strong>
        </div>

        <div className="grid-2">
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
              12-Month Price Trajectory
            </div>
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={asset.priceHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }} />
                  <Area type="monotone" dataKey="price" stroke="#38bdf8" fill="rgba(56, 189, 248, 0.25)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
              Neural Ensemble XAI Factors
            </div>
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(148,163,184,0.25)" />
                  <PolarAngleAxis dataKey="factor" tick={{ fill: '#cbd5e1', fontSize: 10 }} />
                  <Radar dataKey="score" stroke="#f59e0b" fill="rgba(245, 158, 11, 0.35)" />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default ScreenerXaiModal;
