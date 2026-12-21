import {
  Profiler,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { BarChart3, RefreshCw, Table2, Zap } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Skeleton,
  useDebounce,
  type DataOrigin,
} from '@shared';
import { fetchScreenerInstruments } from '../api/screenerApi';
import { SCREENER_SECTORS } from '../model/generateDataset';
import { screenerPerfTracker } from '../model/perfTracker';
import { computeScreenerSummary } from '../model/riskSummary';
import type { ScreenerInstrument } from '../model/types';
import { ScreenerKpiBar } from './ScreenerKpiBar';
import { VirtualizedScreenerGrid } from './VirtualizedScreenerGrid';

// a2-v2-optimized: Route/View & Modal lazy loading isolates ~454 KB of Recharts off critical path
const LazyScreenerChartsView = lazy(() => import('./ScreenerChartsView'));
const LazyScreenerXaiModal = lazy(() => import('./ScreenerXaiModal'));

type SortKey = 'predictedRiskScore' | 'sharpeRatio' | 'price' | 'changePct';
type SubView = 'grid' | 'charts';

/**
 * a2-v2-optimized Market Screener (LO3):
 *  - react-window FixedSizeList virtualization
 *  - React.memo on ScreenerRowView, VirtualizedScreenerGrid, ScreenerKpiBar
 *  - useMemo on filter/sort & 24-step Monte Carlo stress summary
 *  - useCallback stabilized callbacks + shared useDebounce(180ms)
 *  - React.lazy + Suspense for Recharts Charts sub-view & XAI Modal
 */
export function ScreenerContainer() {
  const [instruments, setInstruments] = useState<ScreenerInstrument[]>([]);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dataOrigin, setDataOrigin] = useState<DataOrigin>('live');
  const [reloadNonce, setReloadNonce] = useState(0);

  const [subView, setSubView] = useState<SubView>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [maxRisk, setMaxRisk] = useState(1.0);
  const [sortBy, setSortBy] = useState<SortKey>('predictedRiskScore');
  const [watchlist, setWatchlist] = useState<Set<string>>(
    () => new Set(['inst-0001', 'inst-0003']),
  );
  const [selectedAsset, setSelectedAsset] = useState<ScreenerInstrument | null>(
    null,
  );
  const [marketPulse, setMarketPulse] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoadStatus('loading');
    setLoadError(null);

    fetchScreenerInstruments(controller.signal, reloadNonce > 0)
      .then((res) => {
        if (!active) return;
        setInstruments(res.items);
        setDataOrigin(res.origin);
        setLoadStatus('ready');
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load screener instruments';
        setLoadError(message);
        setLoadStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadNonce]);

  const debouncedQuery = useDebounce(searchQuery, 180);

  const filteredAssets = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return instruments.filter((item) => {
      const matchesSector =
        sectorFilter === 'all' || item.sector === sectorFilter;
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
  }, [instruments, debouncedQuery, sectorFilter, maxRisk, sortBy]);

  const summary = useMemo(() => {
    screenerPerfTracker.summaryComputations += 1;
    return computeScreenerSummary(filteredAssets);
  }, [filteredAssets]);

  const handleToggleWatchlist = useCallback((id: string) => {
    setWatchlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleInspectAsset = useCallback((asset: ScreenerInstrument) => {
    setSelectedAsset(asset);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedAsset(null);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSectorFilter('all');
    setMaxRisk(1.0);
  }, []);

  const handleProfilerRender = useCallback(
    (
      _id: string,
      _phase: 'mount' | 'update' | 'nested-update',
      actualDuration: number,
      baseDuration: number,
    ) => {
      screenerPerfTracker.recordCommit(
        'a2-v2-optimized',
        actualDuration,
        baseDuration,
      );
    },
    [],
  );

  const snap = window.__FINRISK_PERF__;

  return (
    <div className="stack-md">
      <div className="row-between">
        <div>
          <div className="row-gap">
            <h1 style={{ margin: 0, fontSize: 21, letterSpacing: '-0.02em' }}>
              Market &amp; Risk Screener ({instruments.length ? instruments.length.toLocaleString() : '2,500'} Instruments)
            </h1>
            <Badge tone="success">v2 — OPTIMIZED</Badge>
            {loadStatus === 'ready' && (
              <Badge tone={dataOrigin === 'live' ? 'info' : 'warning'}>
                {dataOrigin === 'live' ? 'LIVE FASTAPI' : 'OFFLINE SEED'}
              </Badge>
            )}
          </div>
          <p className="muted" style={{ margin: '3px 0 0' }}>
            FastAPI + MongoDB backend · react-window virtualization · React.memo · useMemo · React.lazy Recharts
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
              Virtualized Grid (2,500)
            </button>
            <button
              type="button"
              className={`segmented-btn ${subView === 'charts' ? 'active' : ''}`}
              onClick={() => setSubView('charts')}
            >
              <BarChart3 size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Recharts (Lazy)
            </button>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => setReloadNonce((n) => n + 1)}
            disabled={loadStatus === 'loading'}
            title="Refetch 2,500 instruments from FastAPI"
          >
            <RefreshCw size={14} /> Refresh API
          </Button>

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
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)', fontSize: 14 }}>
            OPTIMIZED
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Last Commit</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)' }}>
            {snap ? `${snap.lastActualMs.toFixed(1)} ms` : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Max Commit</div>
          <div className="profiler-hud-val" style={{ color: 'var(--accent-primary)' }}>
            {snap ? `${snap.maxActualMs.toFixed(1)} ms` : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Row Renders</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)' }}>
            {screenerPerfTracker.rowRenders.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Live DOM Nodes</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)' }}>
            {snap ? snap.domNodes.toLocaleString() : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Summary Runs</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)' }}>
            {screenerPerfTracker.summaryComputations}
          </div>
        </div>
      </section>

      {loadStatus === 'error' && loadError && (
        <ErrorBanner
          message={loadError}
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
      )}

      {loadStatus === 'loading' ? (
        <Card title="Loading 2,500 financial instruments from FastAPI...">
          <div className="stack-sm">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={240} />
          </div>
        </Card>
      ) : (
        <Profiler id="FinRiskScreener" onRender={handleProfilerRender}>
          <ScreenerKpiBar summary={summary} watchlistSize={watchlist.size} />

          {subView === 'grid' ? (
            <>
              <Card>
                <div className="screener-toolbar">
                  <input
                    id="screener-search"
                    className="input"
                    type="search"
                    placeholder="Search 2,500 tickers, names, or sectors (180ms debounced)..."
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
                  <Button size="sm" variant="secondary" onClick={handleResetFilters}>
                    Reset
                  </Button>
                </div>
              </Card>

              <VirtualizedScreenerGrid
                items={filteredAssets}
                watchlist={watchlist}
                selectedId={selectedAsset?.id ?? null}
                onToggleWatchlist={handleToggleWatchlist}
                onInspect={handleInspectAsset}
              />
            </>
          ) : (
            <Suspense
              fallback={
                <div className="lazy-fallback">
                  Loading deferred Recharts Analytics chunk...
                </div>
              }
            >
              <LazyScreenerChartsView instruments={filteredAssets} summary={summary} />
            </Suspense>
          )}
        </Profiler>
      )}

      {selectedAsset && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="modal-panel">
                <div className="lazy-fallback">Loading XAI Inspector chunk...</div>
              </div>
            </div>
          }
        >
          <LazyScreenerXaiModal asset={selectedAsset} onClose={handleCloseModal} />
        </Suspense>
      )}
    </div>
  );
}

export default ScreenerContainer;
