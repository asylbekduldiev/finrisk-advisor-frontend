import {
  delay,
  httpRequest,
  isSimulatedOrAbortError,
  type RiskTolerance,
} from '@shared';
import type {
  AnalyticsWorkspaceData,
  CfMatrixStats,
  PortfolioSummary,
} from '../model/types';

interface ApiPortfolioResponse {
  risk_tolerance: RiskTolerance;
  investment_budget: number;
  total_invested_usd: number;
  remaining_cash_usd: number;
  portfolio_risk_score: number;
  holdings_count: number;
  holdings: {
    asset_id: string;
    ticker: string;
    name: string;
    sector: string;
    category: string;
    price: number;
    shares: number;
    total_allocated_usd: number;
    predicted_risk_score: number;
    sharpe_ratio: number;
  }[];
}

interface ApiMatrixStatsResponse {
  total_users: number;
  total_items: number;
  total_interaction_cells: number;
  matrix_density_percent: number;
  matrix_sparsity_percent: number;
  average_engagement_score: number;
  cached_item_pairs: number;
  cached_user_pairs: number;
  cache_status: string;
}

function buildFallbackWorkspace(
  riskTolerance: RiskTolerance,
  investmentBudget: number,
): AnalyticsWorkspaceData {
  const holdings = [
    {
      assetId: 'demo-kspi',
      ticker: 'KSPI',
      name: 'Kaspi.kz JSC',
      sector: 'FinTech',
      category: 'stock',
      price: 118.5,
      shares: 84.39,
      totalAllocatedUsd: 10000,
      predictedRiskScore: 0.22,
      sharpeRatio: 1.75,
    },
    {
      assetId: 'demo-aapl',
      ticker: 'AAPL',
      name: 'Apple Inc.',
      sector: 'Technology',
      category: 'stock',
      price: 234.5,
      shares: 34.12,
      totalAllocatedUsd: 8000,
      predictedRiskScore: 0.18,
      sharpeRatio: 1.82,
    },
    {
      assetId: 'demo-kzbond',
      ticker: 'KZBOND_10Y',
      name: 'Kazakhstan Sovereign Eurobond 10Y',
      sector: 'Sovereign Debt',
      category: 'bond',
      price: 98.4,
      shares: 71.14,
      totalAllocatedUsd: 7000,
      predictedRiskScore: 0.11,
      sharpeRatio: 1.44,
    },
    {
      assetId: 'demo-nvda',
      ticker: 'NVDA',
      name: 'NVIDIA Corporation',
      sector: 'Technology',
      category: 'stock',
      price: 138.8,
      shares: 36.02,
      totalAllocatedUsd: 5000,
      predictedRiskScore: 0.42,
      sharpeRatio: 1.48,
    },
  ];

  const totalInvested = holdings.reduce(
    (sum, item) => sum + item.totalAllocatedUsd,
    0,
  );
  const weightedRisk =
    holdings.reduce(
      (sum, item) => sum + item.predictedRiskScore * item.totalAllocatedUsd,
      0,
    ) / totalInvested;

  const portfolio: PortfolioSummary = {
    riskTolerance,
    investmentBudget,
    totalInvestedUsd: totalInvested,
    remainingCashUsd: Math.max(0, investmentBudget - totalInvested),
    portfolioRiskScore: Number(weightedRisk.toFixed(2)),
    holdingsCount: holdings.length,
    holdings,
  };

  const matrixStats: CfMatrixStats = {
    totalUsers: 4,
    totalItems: 12,
    totalInteractionCells: 80,
    matrixDensityPercent: 64.5,
    matrixSparsityPercent: 35.5,
    averageEngagementScore: 4.18,
    cachedItemPairs: 132,
    cachedUserPairs: 12,
    cacheStatus: 'warm',
  };

  return {
    portfolio,
    matrixStats,
    origin: 'fallback',
    lastSyncedAt: new Date().toISOString(),
  };
}

function mapMatrixStats(api: ApiMatrixStatsResponse): CfMatrixStats {
  return {
    totalUsers: api.total_users,
    totalItems: api.total_items,
    totalInteractionCells: api.total_interaction_cells,
    matrixDensityPercent: api.matrix_density_percent,
    matrixSparsityPercent: api.matrix_sparsity_percent,
    averageEngagementScore: api.average_engagement_score,
    cachedItemPairs: api.cached_item_pairs,
    cachedUserPairs: api.cached_user_pairs,
    cacheStatus: api.cache_status,
  };
}

export const analyticsApi = {
  async fetchWorkspace(
    riskTolerance: RiskTolerance,
    investmentBudget: number,
    signal?: AbortSignal,
  ): Promise<AnalyticsWorkspaceData> {
    try {
      const [portfolioApi, matrixApi] = await Promise.all([
        httpRequest<ApiPortfolioResponse>('/interactions/my-portfolio', {
          method: 'GET',
          auth: true,
          signal,
        }),
        httpRequest<ApiMatrixStatsResponse>('/recommendations/matrix-stats', {
          method: 'GET',
          signal,
        }),
      ]);

      return {
        portfolio: {
          riskTolerance: portfolioApi.risk_tolerance,
          investmentBudget: portfolioApi.investment_budget,
          totalInvestedUsd: portfolioApi.total_invested_usd,
          remainingCashUsd: portfolioApi.remaining_cash_usd,
          portfolioRiskScore: portfolioApi.portfolio_risk_score,
          holdingsCount: portfolioApi.holdings_count,
          holdings: portfolioApi.holdings.map((h) => ({
            assetId: h.asset_id,
            ticker: h.ticker,
            name: h.name,
            sector: h.sector,
            category: h.category,
            price: h.price,
            shares: h.shares,
            totalAllocatedUsd: h.total_allocated_usd,
            predictedRiskScore: h.predicted_risk_score,
            sharpeRatio: h.sharpe_ratio,
          })),
        },
        matrixStats: mapMatrixStats(matrixApi),
        origin: 'live',
        lastSyncedAt: new Date().toISOString(),
      };
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      await delay(260, signal);
      return buildFallbackWorkspace(riskTolerance, investmentBudget);
    }
  },

  async rebuildCfCache(signal?: AbortSignal): Promise<CfMatrixStats> {
    try {
      const res = await httpRequest<{ stats: ApiMatrixStatsResponse }>(
        '/recommendations/rebuild-cache',
        { method: 'POST', signal },
      );
      return mapMatrixStats(res.stats);
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      await delay(280, signal);
      return {
        totalUsers: 4,
        totalItems: 12,
        totalInteractionCells: 84,
        matrixDensityPercent: 66.2,
        matrixSparsityPercent: 33.8,
        averageEngagementScore: 4.24,
        cachedItemPairs: 132,
        cachedUserPairs: 12,
        cacheStatus: 'warm (rebuilt)',
      };
    }
  },
};
