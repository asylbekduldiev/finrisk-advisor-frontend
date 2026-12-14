import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  RISK_CEILINGS,
  Skeleton,
  formatCurrency,
  formatPercent,
  type AsyncStatus,
  type BadgeTone,
  type DataOrigin,
  type RiskTolerance,
} from '@shared';
import type {
  FinancialAsset,
  RecommendationAlgorithm,
  RecommendationEntry,
} from '../model/types';

function riskTone(score: number): BadgeTone {
  if (score <= 0.28) return 'success';
  if (score <= 0.58) return 'warning';
  return 'danger';
}

interface RecommendationFeedViewProps {
  algorithm: RecommendationAlgorithm;
  algorithmLabel: string;
  riskTolerance: RiskTolerance;
  items: RecommendationEntry[];
  sectors: string[];
  searchQuery: string;
  sectorFilter: string;
  maxRiskFilter: number;
  cacheStatus: string;
  executionTimeMs: number | null;
  origin: DataOrigin | null;
  status: AsyncStatus;
  interactionStatus: AsyncStatus;
  error: string | null;
  onSelectAlgorithm: (algo: RecommendationAlgorithm) => void;
  onSearchChange: (q: string) => void;
  onSectorChange: (sector: string) => void;
  onMaxRiskChange: (risk: number) => void;
  onInspectAsset: (asset: FinancialAsset) => void;
  onRateAsset: (asset: FinancialAsset, rating: number) => void;
  onAllocateAsset: (asset: FinancialAsset, amountUsd: number) => void;
  onRefresh: () => void;
}

/**
 * Pure Presentational View for the Risk-Aware Recommendation Engine & Catalog.
 * Zero Redux/API coupling — receives data and handlers solely through props.
 */
export function RecommendationFeedView({
  algorithm,
  algorithmLabel,
  riskTolerance,
  items,
  sectors,
  searchQuery,
  sectorFilter,
  maxRiskFilter,
  cacheStatus,
  executionTimeMs,
  origin,
  status,
  interactionStatus,
  error,
  onSelectAlgorithm,
  onSearchChange,
  onSectorChange,
  onMaxRiskChange,
  onInspectAsset,
  onRateAsset,
  onAllocateAsset,
  onRefresh,
}: RecommendationFeedViewProps) {
  const isInitialLoading = status === 'loading' && items.length === 0;
  const ceiling = RISK_CEILINGS[riskTolerance];

  return (
    <div className="stack-md">
      {error && (
        <ErrorBanner
          title="Recommendation Engine Error"
          message={error}
          onRetry={onRefresh}
        />
      )}

      <Card
        title="Risk-Aware Investment Recommendations"
        subtitle={`${algorithmLabel} · Active Risk Ceiling: R_pred ≤ ${ceiling.toFixed(2)} (${riskTolerance.toUpperCase()})`}
        actions={
          <>
            {origin && (
              <Badge tone={origin === 'live' ? 'success' : 'warning'}>
                {origin === 'live'
                  ? 'Live FastAPI + MongoDB'
                  : 'Offline Demo Seed'}
              </Badge>
            )}
            {executionTimeMs !== null && (
              <Badge tone="info">
                {executionTimeMs.toFixed(2)} ms · {cacheStatus}
              </Badge>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={status === 'loading'}
              onClick={onRefresh}
            >
              {status === 'loading' ? 'Computing...' : 'Refresh'}
            </Button>
          </>
        }
      >
        <div className="stack-md">
          {/* Algorithm Switcher */}
          <div className="row-between">
            <div className="row-gap">
              {(
                [
                  ['hybrid', 'Hybrid (Neural Risk + CF)'],
                  ['item-based', 'Item-Based CF (IBCF)'],
                  ['user-based', 'User-Based CF (UBCF)'],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  size="sm"
                  variant={algorithm === key ? 'primary' : 'secondary'}
                  onClick={() => onSelectAlgorithm(key)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <span className="muted" style={{ fontSize: 12 }}>
              Showing {items.length} asset(s)
            </span>
          </div>

          {/* Search & Sector/Risk Filters */}
          <div className="grid-3">
            <input
              className="input"
              type="search"
              placeholder="Search ticker, asset, or tag (240ms debounced)..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />

            <select
              className="select"
              value={sectorFilter}
              onChange={(e) => onSectorChange(e.target.value)}
              aria-label="Filter by sector"
            >
              <option value="all">All Sectors</option>
              {sectors.map((sector) => (
                <option key={sector} value={sector}>
                  {sector}
                </option>
              ))}
            </select>

            <label
              className="row-between"
              style={{
                padding: '0 10px',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 12.5,
              }}
            >
              <span>Max R_pred: {maxRiskFilter.toFixed(2)}</span>
              <input
                type="range"
                min={0.15}
                max={1.0}
                step={0.05}
                value={maxRiskFilter}
                onChange={(e) => onMaxRiskChange(Number(e.target.value))}
                style={{ width: 120 }}
              />
            </label>
          </div>

          {/* Recommendation Cards */}
          {isInitialLoading ? (
            <div className="grid-2">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="task-card">
                  <Skeleton height={22} width="45%" />
                  <Skeleton height={16} width="80%" />
                  <Skeleton height={44} />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No assets match current filters"
              description="Relax the search query or risk ceiling slider, or adjust your investor risk tolerance in Auth & Profile."
            />
          ) : (
            <div className="grid-2">
              {items.map((entry) => {
                const { asset } = entry;
                const { riskMetrics } = asset;
                return (
                  <article key={asset.id} className="task-card" style={{ gap: 10 }}>
                    <div className="row-between">
                      <div className="row-gap">
                        <strong className="mono" style={{ fontSize: 15 }}>
                          {asset.ticker}
                        </strong>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>
                          {asset.name}
                        </span>
                      </div>
                      <Badge tone="info">
                        Match {formatPercent(entry.matchScore)}
                      </Badge>
                    </div>

                    <div className="row-between">
                      <div className="row-gap">
                        <Badge tone="neutral">{asset.sector}</Badge>
                        <Badge tone={riskTone(riskMetrics.predictedRiskScore)}>
                          R_pred {riskMetrics.predictedRiskScore.toFixed(2)}
                        </Badge>
                        <Badge tone="neutral">
                          Sharpe {riskMetrics.sharpeRatioForecast.toFixed(2)}
                        </Badge>
                      </div>
                      <strong className="mono">
                        {formatCurrency(asset.price, asset.currency)}
                      </strong>
                    </div>

                    <p
                      style={{
                        margin: 0,
                        fontSize: 12.5,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {entry.rationale}
                    </p>

                    <div className="row-between" style={{ marginTop: 2 }}>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onInspectAsset(asset)}
                      >
                        Inspect XAI →
                      </Button>

                      <div className="row-gap">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={interactionStatus === 'loading'}
                          onClick={() => onRateAsset(asset, 5)}
                        >
                          ★ 5/5
                        </Button>
                        <Button
                          size="sm"
                          disabled={interactionStatus === 'loading'}
                          onClick={() => onAllocateAsset(asset, 5000)}
                        >
                          + $5k Portfolio
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
