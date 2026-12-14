import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Skeleton,
  formatRelativeTime,
  type RiskTolerance,
} from '@shared';
import {
  fetchAnalyticsWorkspace,
  rebuildCfCacheAsync,
  selectAnalyticsSlice,
  selectPortfolioDerived,
} from '../model/analyticsSlice';
import { HoldingsRiskChartView } from './HoldingsRiskChartView';
import { RiskKpiGridView } from './RiskKpiGridView';
import { SectorAllocationView } from './SectorAllocationView';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

interface AnalyticsDashboardContainerProps {
  riskTolerance: RiskTolerance;
  investmentBudget: number;
}

/**
 * Smart Container for Portfolio Risk Analytics & CF Telemetry.
 */
export function AnalyticsDashboardContainer({
  riskTolerance,
  investmentBudget,
}: AnalyticsDashboardContainerProps) {
  const dispatch = useDispatch<AnyDispatch>();
  const {
    portfolio,
    matrixStats,
    origin,
    lastSyncedAt,
    liveEventsApplied,
    status,
    rebuildStatus,
    error,
  } = useSelector(selectAnalyticsSlice);
  const derived = useSelector(selectPortfolioDerived);

  useEffect(() => {
    const promise = dispatch(
      fetchAnalyticsWorkspace({ riskTolerance, investmentBudget }),
    );
    return () => {
      promise.abort();
    };
  }, [dispatch, riskTolerance, investmentBudget]);

  const handleRefresh = useCallback(() => {
    dispatch(fetchAnalyticsWorkspace({ riskTolerance, investmentBudget }));
  }, [dispatch, riskTolerance, investmentBudget]);

  const handleRebuildCache = useCallback(() => {
    dispatch(rebuildCfCacheAsync());
  }, [dispatch]);

  return (
    <div className="stack-md">
      <div className="row-between">
        <div>
          <h1 style={{ margin: 0, fontSize: 22, letterSpacing: '-0.02em' }}>
            Portfolio Risk Analytics &amp; Neural Ensemble Telemetry
          </h1>
          <p className="muted" style={{ margin: '2px 0 0' }}>
            {lastSyncedAt
              ? `Synced ${formatRelativeTime(lastSyncedAt)} · Listening to decoupled domain events`
              : 'Loading portfolio risk telemetry...'}
          </p>
        </div>

        <div className="row-gap">
          {origin && (
            <Badge tone={origin === 'live' ? 'success' : 'warning'}>
              {origin === 'live' ? 'Live FastAPI' : 'Offline Demo Seed'}
            </Badge>
          )}
          <Button
            size="sm"
            variant="secondary"
            disabled={rebuildStatus === 'loading'}
            onClick={handleRebuildCache}
          >
            {rebuildStatus === 'loading' ? 'Rebuilding...' : 'Rebuild CF Cache'}
          </Button>
          <Button
            size="sm"
            disabled={status === 'loading'}
            onClick={handleRefresh}
          >
            {status === 'loading' ? 'Syncing...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {error && (
        <ErrorBanner
          title="Analytics API Error"
          message={error}
          onRetry={handleRefresh}
        />
      )}

      {status === 'loading' && !portfolio ? (
        <div className="stack-md">
          <div className="grid-kpi">
            {[0, 1, 2, 3].map((idx) => (
              <Card key={idx}>
                <Skeleton height={16} width="65%" />
                <div style={{ marginTop: 12 }}>
                  <Skeleton height={30} width="45%" />
                </div>
              </Card>
            ))}
          </div>
          <div className="grid-2">
            <Card>
              <Skeleton height={220} />
            </Card>
            <Card>
              <Skeleton height={220} />
            </Card>
          </div>
        </div>
      ) : (
        portfolio &&
        matrixStats &&
        derived && (
          <>
            <RiskKpiGridView
              portfolio={portfolio}
              matrixStats={matrixStats}
              ceiling={derived.ceiling}
              withinCeiling={derived.withinCeiling}
              utilizationRatio={derived.utilizationRatio}
              liveEventsApplied={liveEventsApplied}
            />

            <div className="grid-2">
              <HoldingsRiskChartView
                holdings={portfolio.holdings}
                ceiling={derived.ceiling}
              />
              <SectorAllocationView
                sectorBreakdown={derived.sectorBreakdown}
                holdings={portfolio.holdings}
                matrixStats={matrixStats}
              />
            </div>
          </>
        )
      )}
    </div>
  );
}
