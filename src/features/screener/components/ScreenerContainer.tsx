import { Profiler, useState } from 'react';
import { Activity, BarChart3, Table2, Zap } from 'lucide-react';
import { Badge, Button, Card } from '@shared';
import { SCREENER_DATASET_2500, SCREENER_SECTORS } from '../model/generateDataset';
import { screenerPerfTracker } from '../model/perfTracker';
import { computeScreenerSummary } from '../model/riskSummary';
import type { ScreenerInstrument } from '../model/types';
import { ScreenerRowView } from './ScreenerRowView';
// a2-v1-unoptimized: Heavy Recharts views eagerly imported in initial bundle!
import { ScreenerChartsView } from './ScreenerChartsView';
import { ScreenerXaiModal } from './ScreenerXaiModal';

type SortKey = 'predictedRiskScore' | 'sharpeRatio' | 'price' | 'changePct';
type SubView = 'grid' | 'charts';

/**
 * a2-v1-unoptimized Baseline for Assignment 2 (LO3):
 *  - Renders all 2,500 rows directly into the DOM (no react-window virtualization)
 *  - No React.memo / useCallback on ScreenerRowView
 *  - No useMemo on filter/sort or multi-pass computeScreenerSummary
 *  - Eagerly bundles Recharts ScreenerChartsView and ScreenerXaiModal into main chunk
 */
export function ScreenerContainer() {
  const [subView, setSubView] = useState<SubView>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [maxRisk, setMaxRisk] = useState(1.0);
  const [sortBy, setSortBy] = useState<SortKey>('predictedRiskScore');
  const [watchlist, setWatchlist] = useState<Set<string>>(
    () => new Set(['inst-0001', 'inst-0003']),
  );
  const [selectedAsset, setSelectedAsset] = useState<ScreenerInstrument | null>(null);
  const [marketPulse, setMarketPulse] = useState(0);

  // ANTI-PATTERN: Re-filters and sorts 2,500 records on every render (even unrelated marketPulse!)
  const q = searchQuery.trim().toLowerCase();
  const filteredAssets = SCREENER_DATASET_2500.filter((item) => {
    const matchesSector = sectorFilter === 'all' || item.sector === sectorFilter;
    const matchesRisk = item.predictedRiskScore <= maxRisk + 0.001;
    const matchesQuery =
      q.length === 0 ||
      item.ticker.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.sector.toLowerCase().includes(q);
    return matchesSector && matchesRisk && matchesQuery;
  }).sort((a, b) =>
    sortBy === 'sharpeRatio' || sortBy === 'changePct'
      ? b[sortBy] - a[sortBy]
      : a[sortBy] - b[sortBy],
  );

  // ANTI-PATTERN: Re-runs 24-step Monte Carlo stress aggregation on every render
  screenerPerfTracker.summaryComputations += 1;
  const summary = computeScreenerSummary(filteredAssets);

  const toggleWatchlist = (id: string) => {
    setWatchlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleProfilerRender = (
    _id: string,
    _phase: 'mount' | 'update' | 'nested-update',
    actualDuration: number,
    baseDuration: number,
  ) => {
    screenerPerfTracker.recordCommit('a2-v1-unoptimized', actualDuration, baseDuration);
  };

  const snap = window.__FINRISK_PERF__;

  return (
    <div className="stack-md">
      <div className="row-between">
        <div>
          <div className="row-gap">
            <h1 style={{ margin: 0, fontSize: 21, letterSpacing: '-0.02em' }}>
              Market &amp; Risk Screener (2,500 Instruments)
            </h1>
            <Badge tone="danger">v1 — UNOPTIMIZED BASELINE</Badge>
          </div>
          <p className="muted" style={{ margin: '3px 0 0' }}>
            Direct 2,500-row DOM rendering · No memoization · Eager Recharts bundle
          </p>
        </div>

        <div className="row-gap">
          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn ${subView === 'grid' ? 'active' : ''}`}
              onClick={() => setSubView('grid')}
            >
              <Table2 size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Data Grid (2,500)
            </button>
            <button
              type="button"
              className={`segmented-btn ${subView === 'charts' ? 'active' : ''}`}
              onClick={() => setSubView('charts')}
            >
              <BarChart3 size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Recharts Analytics
            </button>
          </div>

          <Button
            id="btn-market-tick"
            size="sm"
            variant="secondary"
            onClick={() => setMarketPulse((p) => p + 1)}
          >
            <Zap size={14} /> Market Pulse (#{marketPulse})
          </Button>
        </div>
      </div>

      {/* Live React Profiler Telemetry HUD */}
      <section className="profiler-hud">
        <div>
          <div className="profiler-hud-label">Mode</div>
          <div className="profiler-hud-val" style={{ color: 'var(--danger-text)', fontSize: 14 }}>
            UNOPTIMIZED
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Last Commit</div>
          <div className="profiler-hud-val" style={{ color: 'var(--warning-text)' }}>
            {snap ? `${snap.lastActualMs.toFixed(1)} ms` : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Max Commit</div>
          <div className="profiler-hud-val" style={{ color: 'var(--danger-text)' }}>
            {snap ? `${snap.maxActualMs.toFixed(1)} ms` : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Row Renders</div>
          <div className="profiler-hud-val">
            {screenerPerfTracker.rowRenders.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Live DOM Nodes</div>
          <div className="profiler-hud-val" style={{ color: 'var(--danger-text)' }}>
            {snap ? snap.domNodes.toLocaleString() : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Summary Runs</div>
          <div className="profiler-hud-val">
            {screenerPerfTracker.summaryComputations}
          </div>
        </div>
      </section>

      <Profiler id="FinRiskScreener" onRender={handleProfilerRender}>
        <section className="grid-kpi">
          <Card className="kpi-card">
            <div className="profiler-hud-label">Matched Instruments</div>
            <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
              {summary.count.toLocaleString()} / 2,500
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
              Watchlisted: {watchlist.size} · Pulse #{marketPulse}
            </div>
          </Card>
          <Card className="kpi-card">
            <div className="profiler-hud-label">Mean Neural Risk (R_pred)</div>
            <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: 'var(--accent-primary)' }}>
              {summary.avgRisk.toFixed(3)}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
              Avg VaR 95%: {summary.avgVar95}% · Sharpe {summary.avgSharpe}
            </div>
          </Card>
          <Card className="kpi-card">
            <div className="profiler-hud-label">Fiduciary Eligible (≤0.28)</div>
            <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: 'var(--success-text)' }}>
              {summary.conservativeEligible.toLocaleString()}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
              Moderate (≤0.58): {summary.moderateEligible.toLocaleString()}
            </div>
          </Card>
          <Card className="kpi-card">
            <div className="profiler-hud-label">Monte Carlo Stress Index</div>
            <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: 'var(--warning-text)' }}>
              <Activity size={17} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              {summary.stressIndex}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
              High-Risk Flagged: {summary.highRiskFlagged.toLocaleString()}
            </div>
          </Card>
        </section>

        {subView === 'grid' ? (
          <>
            <Card>
              <div className="screener-toolbar">
                <input
                  id="screener-search"
                  className="input"
                  type="search"
                  placeholder="Search 2,500 tickers, names, or sectors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select
                  className="select"
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                >
                  <option value="all">All Sectors (10)</option>
                  {SCREENER_SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                >
                  <option value="predictedRiskScore">Sort: Risk (Low → High)</option>
                  <option value="sharpeRatio">Sort: Sharpe (High → Low)</option>
                  <option value="price">Sort: Price (Low → High)</option>
                  <option value="changePct">Sort: 24h % (High → Low)</option>
                </select>
                <label className="row-gap" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  <span>Max R_pred: {maxRisk.toFixed(2)}</span>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={maxRisk}
                    onChange={(e) => setMaxRisk(Number(e.target.value))}
                  />
                </label>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setSectorFilter('all');
                    setMaxRisk(1.0);
                  }}
                >
                  Reset
                </Button>
              </div>
            </Card>

            <section className="screener-viewport-raw">
              <div className="screener-header-row">
                <div>Ticker</div>
                <div>Instrument Name</div>
                <div>Sector</div>
                <div>Price</div>
                <div>24h %</div>
                <div>R_pred</div>
                <div>Sharpe</div>
                <div>VaR 95%</div>
                <div>Actions</div>
              </div>
              {filteredAssets.map((asset) => (
                <ScreenerRowView
                  key={asset.id}
                  asset={asset}
                  isWatchlisted={watchlist.has(asset.id)}
                  isSelected={selectedAsset?.id === asset.id}
                  onToggleWatchlist={(id) => toggleWatchlist(id)}
                  onInspect={(item) => setSelectedAsset(item)}
                />
              ))}
            </section>
          </>
        ) : (
          <ScreenerChartsView instruments={filteredAssets} summary={summary} />
        )}
      </Profiler>

      {selectedAsset && (
        <ScreenerXaiModal
          asset={selectedAsset}
          onClose={() => setSelectedAsset(null)}
        />
      )}
    </div>
  );
}

export default ScreenerContainer;
