import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useParams } from 'react-router-dom';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Brain, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, Skeleton } from '@shared';
import {
  fetchInstrumentDetailAsync,
  selectScreenerSlice,
} from '../model/screenerSlice';
import type { ScreenerInstrument } from '../model/types';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

interface DetailLocationState {
  fromSearch?: string;
  assetPreview?: ScreenerInstrument;
}

/**
 * Dynamic Route Page: `/screener/:instrumentId`
 * Loads the specific instrument asynchronously via Redux Toolkit `createAsyncThunk`
 * and preserves the user's previous URL filter query when navigating back.
 */
export function ScreenerDetailContainer() {
  const { instrumentId = 'KSPI' } = useParams<{ instrumentId: string }>();
  const location = useLocation();
  const dispatch = useDispatch<AnyDispatch>();
  const slice = useSelector(selectScreenerSlice);

  const navState = location.state as DetailLocationState | null;
  const backUrl = `/screener${navState?.fromSearch ?? ''}`;

  useEffect(() => {
    const promise = dispatch(fetchInstrumentDetailAsync(instrumentId));
    return () => {
      promise.abort();
    };
  }, [dispatch, instrumentId]);

  const asset: ScreenerInstrument | null =
    slice.detailItem &&
    (slice.detailItem.ticker.toLowerCase() === instrumentId.toLowerCase() ||
      slice.detailItem.id.toLowerCase() === instrumentId.toLowerCase())
      ? slice.detailItem
      : navState?.assetPreview &&
          (navState.assetPreview.ticker.toLowerCase() === instrumentId.toLowerCase() ||
            navState.assetPreview.id.toLowerCase() === instrumentId.toLowerCase())
        ? navState.assetPreview
        : null;

  return (
    <div className="stack-md">
      <div className="row-between">
        <div className="row-gap">
          <Link to={backUrl} className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to Screener{navState?.fromSearch ? ' (Filters Preserved)' : ''}
          </Link>
          <Badge tone="info">Dynamic Param :instrumentId = {instrumentId}</Badge>
          <Badge tone={slice.detailOrigin === 'live' ? 'success' : 'warning'}>
            {slice.detailOrigin === 'live' ? 'LIVE COSMOS DB' : 'OFFLINE SEED'}
          </Badge>
        </div>
        <div className="row-gap" style={{ gap: 6 }}>
          {['KSPI', 'NVDA', 'AAPL', 'KZBOND', 'IBIT'].map((ticker) => (
            <Link
              key={ticker}
              to={`/screener/${ticker}`}
              state={navState}
              className={`btn btn-sm ${ticker.toLowerCase() === instrumentId.toLowerCase() ? 'btn-primary' : 'btn-secondary'}`}
              style={{ textDecoration: 'none' }}
            >
              {ticker}
            </Link>
          ))}
        </div>
      </div>

      {slice.detailStatus === 'failed' && slice.detailError && !asset && (
        <ErrorBanner
          title={`Instrument "${instrumentId}" not found`}
          message={slice.detailError}
          onRetry={() => dispatch(fetchInstrumentDetailAsync(instrumentId))}
        />
      )}

      {slice.detailStatus === 'loading' && !asset ? (
        <Card title={`Loading instrument ${instrumentId} via RTK createAsyncThunk...`}>
          <div className="stack-sm">
            <Skeleton height={36} width="55%" />
            <Skeleton height={120} />
            <Skeleton height={220} />
          </div>
        </Card>
      ) : asset ? (
        <>
          <Card>
            <div className="row-between">
              <div>
                <div className="row-gap">
                  <span className="mono" style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent-text)' }}>
                    {asset.ticker}
                  </span>
                  <Badge tone="info">{asset.exchange}</Badge>
                  <Badge tone="neutral">{asset.assetClass}</Badge>
                  <Badge tone="neutral">{asset.sector}</Badge>
                </div>
                <h1 style={{ margin: '6px 0 0', fontSize: 20 }}>{asset.name}</h1>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="mono" style={{ fontSize: 26, fontWeight: 800 }}>
                  ${asset.price.toFixed(2)}
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: asset.changePct >= 0 ? 'var(--success-text)' : 'var(--danger-text)',
                  }}
                >
                  {asset.changePct >= 0 ? '+' : ''}
                  {asset.changePct.toFixed(2)}% (24h) · Cap ${asset.marketCapB.toFixed(1)}B
                </div>
              </div>
            </div>
          </Card>

          <div className="grid-4">
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>Predicted Ensemble Risk</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
                {asset.predictedRiskScore.toFixed(2)}
              </div>
              <Badge tone={asset.predictedRiskScore <= 0.28 ? 'success' : asset.predictedRiskScore <= 0.58 ? 'warning' : 'danger'}>
                {asset.predictedRiskScore <= 0.28 ? 'Conservative Safe' : asset.predictedRiskScore <= 0.58 ? 'Moderate Band' : 'High Risk'}
              </Badge>
            </Card>
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>95% Value at Risk (VaR)</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
                {(asset.var95 * 100).toFixed(1)}%
              </div>
              <div className="muted" style={{ fontSize: 11 }}>Daily downside bound</div>
            </Card>
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>Sharpe Ratio</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: 'var(--success-text)' }}>
                {asset.sharpeRatio.toFixed(2)}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>Risk-adjusted return</div>
            </Card>
            <Card>
              <div className="muted" style={{ fontSize: 11.5 }}>Market Beta</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
                {asset.beta.toFixed(2)}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>Systematic sensitivity</div>
            </Card>
          </div>

          <div className="grid-2">
            <Card title="12-Month Price Trajectory (Recharts)">
              <div style={{ width: '100%', height: 250 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={asset.priceHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={11} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.22}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Neural Ensemble XAI Risk Attribution (LSTM + FinBERT + XGBoost)">
              <div className="stack-md">
                {[
                  { label: 'LSTM Temporal Volatility (35%)', value: asset.lstmVol, color: '#3b82f6' },
                  { label: 'FinBERT News Sentiment Risk (35%)', value: asset.finbertSentiment, color: '#8b5cf6' },
                  { label: 'XGBoost Fundamental Factors (30%)', value: asset.xgboostFund, color: '#10b981' },
                ].map((bar) => (
                  <div key={bar.label} className="stack-sm" style={{ gap: 5 }}>
                    <div className="row-between" style={{ fontSize: 12.5 }}>
                      <span className="row-gap" style={{ gap: 6 }}>
                        <Brain size={14} color={bar.color} />
                        <strong>{bar.label}</strong>
                      </span>
                      <span className="mono" style={{ fontWeight: 700 }}>
                        {bar.value.toFixed(2)}
                      </span>
                    </div>
                    <div style={{ height: 9, borderRadius: 99, background: 'var(--bg-surface-subtle)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, Math.round(bar.value * 100))}%`, height: '100%', background: bar.color }} />
                    </div>
                  </div>
                ))}

                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface-subtle)',
                    fontSize: 12,
                  }}
                  className="row-gap"
                >
                  <ShieldAlert size={16} color="var(--accent-primary)" />
                  <span className="muted">
                    Weighted ensemble score = <strong className="mono">0.35×LSTM + 0.35×FinBERT + 0.30×XGBoost = {asset.predictedRiskScore.toFixed(2)}</strong>
                  </span>
                </div>

                <div>
                  <Button size="sm" variant="secondary" onClick={() => dispatch(fetchInstrumentDetailAsync(instrumentId))}>
                    Re-fetch from Azure API
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default ScreenerDetailContainer;
