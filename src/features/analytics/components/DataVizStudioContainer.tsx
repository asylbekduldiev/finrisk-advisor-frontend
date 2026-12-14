import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { Badge, Card, ErrorBanner, Skeleton, type RiskTolerance } from '@shared';
import {
  fetchAnalyticsWorkspace,
  selectAnalyticsSlice,
  selectPortfolioDerived,
} from '../model/analyticsSlice';
import { FrontierScatterChartView } from './FrontierScatterChartView';
import { HoldingsRiskChartView } from './HoldingsRiskChartView';
import { SectorAllocationView } from './SectorAllocationView';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

interface DataVizStudioContainerProps {
  riskTolerance: RiskTolerance;
  investmentBudget: number;
}

/**
 * Dedicated Data Visualization Studio container (fulfills Assignment 1 Data Visualization module).
 */
export function DataVizStudioContainer({
  riskTolerance,
  investmentBudget,
}: DataVizStudioContainerProps) {
  const dispatch = useDispatch<AnyDispatch>();
  const { portfolio, matrixStats, status, error } =
    useSelector(selectAnalyticsSlice);
  const derived = useSelector(selectPortfolioDerived);

  useEffect(() => {
    if (status === 'idle') {
      const p = dispatch(
        fetchAnalyticsWorkspace({ riskTolerance, investmentBudget }),
      );
      return () => p.abort();
    }
    return undefined;
  }, [dispatch, status, riskTolerance, investmentBudget]);

  if (error) {
    return (
      <ErrorBanner
        title="Visualization Telemetry Error"
        message={error}
        onRetry={() =>
          dispatch(fetchAnalyticsWorkspace({ riskTolerance, investmentBudget }))
        }
      />
    );
  }

  if (!portfolio || !matrixStats || !derived) {
    return (
      <div className="grid-2">
        <Card>
          <Skeleton height={240} />
        </Card>
        <Card>
          <Skeleton height={240} />
        </Card>
      </div>
    );
  }

  return (
    <div className="stack-md">
      <div className="row-between">
        <div>
          <h1 style={{ margin: 0, fontSize: 22, letterSpacing: '-0.02em' }}>
            Data Visualization Studio
          </h1>
          <p className="muted" style={{ margin: '2px 0 0' }}>
            Interactive SVG charts for Neural Risk Gating, Efficient Frontier,
            and Portfolio Sector Exposure
          </p>
        </div>
        <div className="row-gap">
          <Badge tone="info">Pure SVG · Zero Chart Bloat</Badge>
          <Badge tone={derived.withinCeiling ? 'success' : 'danger'}>
            Portfolio R_pred {portfolio.portfolioRiskScore.toFixed(2)} /{' '}
            {derived.ceiling.toFixed(2)}
          </Badge>
        </div>
      </div>

      <FrontierScatterChartView
        holdings={portfolio.holdings}
        ceiling={derived.ceiling}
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
    </div>
  );
}
