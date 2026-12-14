import type { DataOrigin, RiskTolerance } from '@shared';

export interface PortfolioHolding {
  assetId: string;
  ticker: string;
  name: string;
  sector: string;
  category: string;
  price: number;
  shares: number;
  totalAllocatedUsd: number;
  predictedRiskScore: number;
  sharpeRatio: number;
}

export interface PortfolioSummary {
  riskTolerance: RiskTolerance;
  investmentBudget: number;
  totalInvestedUsd: number;
  remainingCashUsd: number;
  portfolioRiskScore: number;
  holdingsCount: number;
  holdings: PortfolioHolding[];
}

export interface CfMatrixStats {
  totalUsers: number;
  totalItems: number;
  totalInteractionCells: number;
  matrixDensityPercent: number;
  matrixSparsityPercent: number;
  averageEngagementScore: number;
  cachedItemPairs: number;
  cachedUserPairs: number;
  cacheStatus: string;
}

export interface AnalyticsWorkspaceData {
  portfolio: PortfolioSummary;
  matrixStats: CfMatrixStats;
  origin: DataOrigin;
  lastSyncedAt: string;
}
