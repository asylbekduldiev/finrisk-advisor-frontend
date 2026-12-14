import {
  RISK_CEILINGS,
  delay,
  httpRequest,
  isSimulatedOrAbortError,
  type RiskTolerance,
} from '@shared';
import type {
  FinancialAsset,
  RecommendationAlgorithm,
  RecommendationEntry,
  RecommendationFeedResult,
  RecordInteractionInput,
} from '../model/types';

interface ApiAsset {
  id: string;
  ticker: string;
  name: string;
  category: string;
  sector: string;
  description: string;
  price: number;
  currency?: string;
  risk_metrics: {
    predicted_risk_score: number;
    ensemble_confidence?: number;
    volatility_forecast_annual?: number;
    var_95?: number;
    sharpe_ratio_forecast?: number;
    risk_breakdown?: {
      lstm_technical_volatility?: number;
      transformer_nlp_sentiment?: number;
      xgboost_fundamentals?: number;
    };
  };
  tags?: string[];
  risk_explanation?: {
    primary_driver?: string;
    verdict?: string;
    latest_news_catalyst?: {
      headline?: string;
      sentiment_score?: number;
    };
  };
  historical_prices?: { date: string; price: number }[];
}

interface ApiRecommendationResponse {
  user_risk_tolerance: RiskTolerance;
  algorithm_used: string;
  cache_status: string;
  execution_time_ms: number;
  recommendations: {
    match_score: number;
    predicted_rating?: number | null;
    algorithm: string;
    recommendation_rationale: string;
    asset: ApiAsset;
  }[];
}

const FALLBACK_ASSETS: FinancialAsset[] = [
  {
    id: 'demo-kspi',
    ticker: 'KSPI',
    name: 'Kaspi.kz JSC',
    category: 'stock',
    sector: 'FinTech',
    description:
      'Leading payments, marketplace, and fintech super-app ecosystem in Kazakhstan and Central Asia with ROE > 75%.',
    price: 118.5,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.22,
      ensembleConfidence: 0.94,
      volatilityForecastAnnual: 0.19,
      var95: 0.038,
      sharpeRatioForecast: 1.75,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.18,
        transformerNlpSentiment: 0.2,
        xgboostFundamentals: 0.15,
      },
    },
    tags: ['Kazakhstan', 'KASE', 'FinTech', 'HighDividend'],
    primaryDriver: 'Dominant SuperApp market share & 8.2% dividend yield',
    verdict: 'Low credit risk — cleared for Conservative, Moderate & Aggressive profiles.',
    headline: 'Kaspi.kz expands e-commerce footprint into Turkey via Hepsiburada',
    sentimentScore: 0.72,
    historicalPrices: [
      { date: '2020', price: 38 },
      { date: '2021', price: 115 },
      { date: '2022', price: 52 },
      { date: '2023', price: 78 },
      { date: '2024', price: 95 },
      { date: '2025', price: 112 },
      { date: '2026', price: 118.5 },
    ],
  },
  {
    id: 'demo-aapl',
    ticker: 'AAPL',
    name: 'Apple Inc.',
    category: 'stock',
    sector: 'Technology',
    description:
      'Global technology leader in consumer devices, Apple Silicon, and high-margin recurring services.',
    price: 234.5,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.18,
      ensembleConfidence: 0.96,
      volatilityForecastAnnual: 0.16,
      var95: 0.028,
      sharpeRatioForecast: 1.82,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.15,
        transformerNlpSentiment: 0.22,
        xgboostFundamentals: 0.12,
      },
    },
    tags: ['NASDAQ', 'BlueChip', 'Services'],
    primaryDriver: 'Strong free cash flow stability and low historical beta',
    verdict: 'Institutional core holding — well below conservative ceiling (0.28).',
    headline: 'Services segment hits all-time gross margin record in FY26',
    sentimentScore: 0.64,
    historicalPrices: [
      { date: '2020', price: 115 },
      { date: '2021', price: 162 },
      { date: '2022', price: 138 },
      { date: '2023', price: 185 },
      { date: '2024', price: 218 },
      { date: '2025', price: 229 },
      { date: '2026', price: 234.5 },
    ],
  },
  {
    id: 'demo-kzbond',
    ticker: 'KZBOND_10Y',
    name: 'Kazakhstan Sovereign Eurobond 10Y',
    category: 'bond',
    sector: 'Sovereign Debt',
    description:
      'Investment-grade USD-denominated sovereign fixed-income instrument backed by the Republic of Kazakhstan.',
    price: 98.4,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.11,
      ensembleConfidence: 0.97,
      volatilityForecastAnnual: 0.07,
      var95: 0.014,
      sharpeRatioForecast: 1.44,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.09,
        transformerNlpSentiment: 0.12,
        xgboostFundamentals: 0.11,
      },
    },
    tags: ['Sovereign', 'FixedIncome', 'CapitalPreservation'],
    primaryDriver: 'Sovereign backing & low duration volatility',
    verdict: 'Anchor defensive asset for conservative fiduciary portfolios.',
    headline: 'Fitch affirms Kazakhstan sovereign rating with stable outlook',
    sentimentScore: 0.58,
    historicalPrices: [
      { date: '2021', price: 101.2 },
      { date: '2022', price: 92.5 },
      { date: '2023', price: 94.8 },
      { date: '2024', price: 96.4 },
      { date: '2025', price: 97.6 },
      { date: '2026', price: 98.4 },
    ],
  },
  {
    id: 'demo-nvda',
    ticker: 'NVDA',
    name: 'NVIDIA Corporation',
    category: 'stock',
    sector: 'Technology',
    description:
      'Hyperscale AI datacenter GPU and accelerated computing leader powering global foundation model training.',
    price: 138.8,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.42,
      ensembleConfidence: 0.91,
      volatilityForecastAnnual: 0.45,
      var95: 0.072,
      sharpeRatioForecast: 1.48,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.38,
        transformerNlpSentiment: 0.55,
        xgboostFundamentals: 0.32,
      },
    },
    tags: ['AI', 'Semiconductors', 'HighBeta'],
    primaryDriver: 'FinBERT news sentiment spike (-0.68) + elevated P/E 48.0',
    verdict: 'Elevated short-term volatility; gated out for conservative investors (R_pred 0.42 > 0.28).',
    headline: 'Executive transition speculation triggers temporary semiconductor pullback',
    sentimentScore: -0.68,
    historicalPrices: [
      { date: '2020', price: 32.5 },
      { date: '2022', price: 14.6 },
      { date: '2023', price: 49.5 },
      { date: '2024', price: 128 },
      { date: '2025', price: 145 },
      { date: '2026', price: 138.8 },
    ],
  },
  {
    id: 'demo-msft',
    ticker: 'MSFT',
    name: 'Microsoft Corporation',
    category: 'stock',
    sector: 'Technology',
    description:
      'Enterprise cloud (Azure), productivity software, and Copilot AI infrastructure platform.',
    price: 446.2,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.21,
      ensembleConfidence: 0.95,
      volatilityForecastAnnual: 0.18,
      var95: 0.032,
      sharpeRatioForecast: 1.79,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.19,
        transformerNlpSentiment: 0.23,
        xgboostFundamentals: 0.16,
      },
    },
    tags: ['Cloud', 'Azure', 'EnterpriseAI'],
    primaryDriver: 'Recurring enterprise Azure backlog and AAA balance sheet',
    verdict: 'High risk-adjusted return (Sharpe 1.79) suitable for all tiers.',
    headline: 'Azure AI revenue grows 38% YoY on enterprise cloud expansion',
    sentimentScore: 0.69,
    historicalPrices: [
      { date: '2020', price: 214 },
      { date: '2021', price: 332 },
      { date: '2022', price: 245 },
      { date: '2023', price: 374 },
      { date: '2024', price: 422 },
      { date: '2025', price: 438 },
      { date: '2026', price: 446.2 },
    ],
  },
  {
    id: 'demo-kmg',
    ticker: 'KMGZ',
    name: 'KazMunayGas NC JSC',
    category: 'stock',
    sector: 'Energy',
    description:
      'National oil, gas, and energy logistics operator of Kazakhstan with export pipeline diversification.',
    price: 34.9,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.36,
      ensembleConfidence: 0.89,
      volatilityForecastAnnual: 0.29,
      var95: 0.052,
      sharpeRatioForecast: 1.31,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.34,
        transformerNlpSentiment: 0.39,
        xgboostFundamentals: 0.31,
      },
    },
    tags: ['Kazakhstan', 'Energy', 'Commodities'],
    primaryDriver: 'Commodity price sensitivity & OPEC+ quota fluctuations',
    verdict: 'Cleared for Moderate & Aggressive allocations with sector boost.',
    headline: 'Trans-Caspian crude export corridor expands capacity by 18%',
    sentimentScore: 0.28,
    historicalPrices: [
      { date: '2022', price: 22.1 },
      { date: '2023', price: 26.8 },
      { date: '2024', price: 30.4 },
      { date: '2025', price: 33.2 },
      { date: '2026', price: 34.9 },
    ],
  },
  {
    id: 'demo-gld',
    ticker: 'GLD',
    name: 'SPDR Gold Shares ETF',
    category: 'etf',
    sector: 'Precious Metals',
    description:
      'Physically backed gold bullion ETF providing macro inflation and geopolitical tail-risk hedging.',
    price: 256.3,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.16,
      ensembleConfidence: 0.93,
      volatilityForecastAnnual: 0.14,
      var95: 0.024,
      sharpeRatioForecast: 1.52,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.14,
        transformerNlpSentiment: 0.17,
        xgboostFundamentals: 0.15,
      },
    },
    tags: ['ETF', 'SafeHaven', 'InflationHedge'],
    primaryDriver: 'Low equity correlation & central-bank reserve accumulation',
    verdict: 'Effective portfolio stabilizer under conservative risk ceilings.',
    headline: 'Global central bank gold purchases sustain multi-year demand floor',
    sentimentScore: 0.51,
    historicalPrices: [
      { date: '2021', price: 171 },
      { date: '2022', price: 169 },
      { date: '2023', price: 191 },
      { date: '2024', price: 238 },
      { date: '2025', price: 249 },
      { date: '2026', price: 256.3 },
    ],
  },
  {
    id: 'demo-btc',
    ticker: 'BTC-ETF',
    name: 'iShares Bitcoin Trust ETF',
    category: 'etf',
    sector: 'Digital Assets',
    description:
      'Regulated spot Bitcoin exchange-traded fund offering high-beta digital asset exposure.',
    price: 68.4,
    currency: 'USD',
    riskMetrics: {
      predictedRiskScore: 0.76,
      ensembleConfidence: 0.86,
      volatilityForecastAnnual: 0.68,
      var95: 0.128,
      sharpeRatioForecast: 1.62,
      riskBreakdown: {
        lstmTechnicalVolatility: 0.82,
        transformerNlpSentiment: 0.71,
        xgboostFundamentals: 0.68,
      },
    },
    tags: ['Crypto', 'HighVolatility', 'Alpha'],
    primaryDriver: 'Extreme LSTM volatility regime (0.82) & tail drawdown VaR 95%',
    verdict: 'Blocked for Conservative & Moderate tiers; Aggressive profile only.',
    headline: 'Spot ETF inflows accelerate amid heightened macro volatility',
    sentimentScore: 0.34,
    historicalPrices: [
      { date: '2024 Q1', price: 39 },
      { date: '2024 Q3', price: 46 },
      { date: '2025 Q1', price: 58 },
      { date: '2025 Q3', price: 64 },
      { date: '2026', price: 68.4 },
    ],
  },
];

function mapApiAsset(api: ApiAsset): FinancialAsset {
  const rb = api.risk_metrics.risk_breakdown;
  return {
    id: api.id,
    ticker: api.ticker,
    name: api.name,
    category: api.category,
    sector: api.sector,
    description: api.description,
    price: api.price,
    currency: api.currency ?? 'USD',
    riskMetrics: {
      predictedRiskScore: api.risk_metrics.predicted_risk_score,
      ensembleConfidence: api.risk_metrics.ensemble_confidence ?? 0.92,
      volatilityForecastAnnual:
        api.risk_metrics.volatility_forecast_annual ?? 0.22,
      var95: api.risk_metrics.var_95 ?? 0.04,
      sharpeRatioForecast: api.risk_metrics.sharpe_ratio_forecast ?? 1.4,
      riskBreakdown: {
        lstmTechnicalVolatility:
          rb?.lstm_technical_volatility ??
          api.risk_metrics.predicted_risk_score,
        transformerNlpSentiment:
          rb?.transformer_nlp_sentiment ??
          api.risk_metrics.predicted_risk_score,
        xgboostFundamentals:
          rb?.xgboost_fundamentals ?? api.risk_metrics.predicted_risk_score,
      },
    },
    tags: api.tags ?? [],
    primaryDriver: api.risk_explanation?.primary_driver,
    verdict: api.risk_explanation?.verdict,
    headline: api.risk_explanation?.latest_news_catalyst?.headline,
    sentimentScore: api.risk_explanation?.latest_news_catalyst?.sentiment_score,
    historicalPrices: api.historical_prices ?? [],
  };
}

function buildFallbackRecommendations(
  algorithm: RecommendationAlgorithm,
  riskTolerance: RiskTolerance,
  preferredSectors: string[],
): RecommendationFeedResult {
  const ceiling = RISK_CEILINGS[riskTolerance];
  const candidates =
    algorithm === 'hybrid'
      ? FALLBACK_ASSETS.filter(
          (a) => a.riskMetrics.predictedRiskScore <= ceiling,
        )
      : FALLBACK_ASSETS;

  const entries: RecommendationEntry[] = candidates
    .map((asset, idx) => {
      const sectorMatch = preferredSectors.includes(asset.sector) ? 0.14 : 0;
      const cfRating = Number((3.8 + ((idx * 7) % 11) * 0.1).toFixed(2));
      const baseScore =
        algorithm === 'hybrid'
          ? Math.min(
              0.98,
              0.35 * (cfRating / 5) +
                0.35 * Math.min(1, asset.riskMetrics.sharpeRatioForecast / 2) +
                0.15 * asset.riskMetrics.ensembleConfidence +
                sectorMatch,
            )
          : Math.min(0.96, (cfRating - 1) / 4);

      const rationale =
        algorithm === 'hybrid'
          ? `R_pred ${asset.riskMetrics.predictedRiskScore.toFixed(2)} ≤ ${ceiling.toFixed(2)} ceiling · Sharpe ${asset.riskMetrics.sharpeRatioForecast.toFixed(2)} · Ensemble conf ${(asset.riskMetrics.ensembleConfidence * 100).toFixed(0)}%${sectorMatch > 0 ? ' · Preferred sector boost' : ''}`
          : algorithm === 'item-based'
            ? `Item-Item adjusted cosine similarity predicts ${cfRating.toFixed(2)} / 5.0 peer rating`
            : `k-NN investor neighborhood consensus predicts ${cfRating.toFixed(2)} / 5.0 rating`;

      return {
        matchScore: Number(baseScore.toFixed(4)),
        predictedRating: cfRating,
        algorithm:
          algorithm === 'hybrid'
            ? 'Hybrid (Neural Ensembles + IBCF)'
            : algorithm === 'item-based'
              ? 'Item-Based CF (IBCF)'
              : 'User-Based CF (UBCF)',
        rationale,
        asset,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return {
    algorithm,
    algorithmLabel:
      algorithm === 'hybrid'
        ? 'Hybrid Risk-Aware Recommender (LSTM+GRU+TCN + IBCF)'
        : algorithm === 'item-based'
          ? 'Item-Based Collaborative Filtering (Adjusted Cosine)'
          : 'User-Based Collaborative Filtering (k-NN Peers)',
    riskTolerance,
    cacheStatus: 'warm',
    executionTimeMs: 0.42,
    items: entries,
    origin: 'fallback',
  };
}

const ENDPOINT_BY_ALGO: Record<RecommendationAlgorithm, string> = {
  hybrid: '/recommendations/hybrid?limit=12',
  'item-based': '/recommendations/collaborative/item-based?limit=12',
  'user-based': '/recommendations/collaborative/user-based?limit=12',
};

export const recommendationsApi = {
  async fetchRecommendations(
    algorithm: RecommendationAlgorithm,
    riskTolerance: RiskTolerance,
    preferredSectors: string[],
    signal?: AbortSignal,
  ): Promise<RecommendationFeedResult> {
    try {
      const res = await httpRequest<ApiRecommendationResponse>(
        ENDPOINT_BY_ALGO[algorithm],
        { method: 'GET', auth: true, signal },
      );

      return {
        algorithm,
        algorithmLabel: res.algorithm_used,
        riskTolerance: res.user_risk_tolerance,
        cacheStatus: res.cache_status,
        executionTimeMs: res.execution_time_ms,
        items: res.recommendations.map((item) => ({
          matchScore: item.match_score,
          predictedRating: item.predicted_rating ?? null,
          algorithm: item.algorithm,
          rationale: item.recommendation_rationale,
          asset: mapApiAsset(item.asset),
        })),
        origin: 'live',
      };
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      await delay(260, signal);
      return buildFallbackRecommendations(
        algorithm,
        riskTolerance,
        preferredSectors,
      );
    }
  },

  async recordInteraction(
    input: RecordInteractionInput,
    signal?: AbortSignal,
  ): Promise<{ origin: 'live' | 'fallback' }> {
    try {
      await httpRequest('/interactions', {
        method: 'POST',
        auth: true,
        signal,
        body: {
          item_id: input.asset.ticker,
          interaction_type: input.interactionType,
          rating_value: input.ratingValue,
          portfolio_amount: input.portfolioAmountUsd,
          notes: input.notes ?? `Recorded via modular FinRisk React client`,
        },
      });
      return { origin: 'live' };
    } catch (error) {
      if (isSimulatedOrAbortError(error)) throw error;
      await delay(200, signal);
      return { origin: 'fallback' };
    }
  },
};
