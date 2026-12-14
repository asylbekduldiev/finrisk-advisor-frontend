import type { DataOrigin, RiskTolerance } from '@shared';

export type RecommendationAlgorithm = 'hybrid' | 'item-based' | 'user-based';

export interface RiskBreakdown {
  lstmTechnicalVolatility: number;
  transformerNlpSentiment: number;
  xgboostFundamentals: number;
}

export interface RiskMetrics {
  predictedRiskScore: number;
  ensembleConfidence: number;
  volatilityForecastAnnual: number;
  var95: number;
  sharpeRatioForecast: number;
  riskBreakdown: RiskBreakdown;
}

export interface HistoricalPricePoint {
  date: string;
  price: number;
}

export interface FinancialAsset {
  id: string;
  ticker: string;
  name: string;
  category: string;
  sector: string;
  description: string;
  price: number;
  currency: string;
  riskMetrics: RiskMetrics;
  tags: string[];
  primaryDriver?: string;
  verdict?: string;
  headline?: string;
  sentimentScore?: number;
  historicalPrices: HistoricalPricePoint[];
}

export interface RecommendationEntry {
  matchScore: number;
  predictedRating: number | null;
  algorithm: string;
  rationale: string;
  asset: FinancialAsset;
}

export interface RecommendationFeedResult {
  algorithm: RecommendationAlgorithm;
  algorithmLabel: string;
  riskTolerance: RiskTolerance;
  cacheStatus: string;
  executionTimeMs: number;
  items: RecommendationEntry[];
  origin: DataOrigin;
}

export interface RecordInteractionInput {
  asset: FinancialAsset;
  interactionType: 'rating' | 'portfolio_add' | 'watchlist';
  ratingValue?: number;
  portfolioAmountUsd?: number;
  notes?: string;
}
