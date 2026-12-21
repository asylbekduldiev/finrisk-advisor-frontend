export interface PricePoint {
  month: string;
  price: number;
  volatility: number;
}

export interface ScreenerInstrument {
  id: string;
  ticker: string;
  name: string;
  sector: string;
  exchange: string;
  assetClass: 'Equity' | 'ETF' | 'Sovereign Bond' | 'Corp Bond';
  price: number;
  changePct: number;
  marketCapB: number;
  predictedRiskScore: number;
  lstmVol: number;
  finbertSentiment: number;
  xgboostFund: number;
  sharpeRatio: number;
  var95: number;
  beta: number;
  priceHistory: PricePoint[];
}

export interface SectorStat {
  sector: string;
  count: number;
  avgRisk: number;
  avgSharpe: number;
  totalMarketCapB: number;
}

export interface ScreenerSummaryMetrics {
  count: number;
  avgRisk: number;
  avgSharpe: number;
  avgVar95: number;
  conservativeEligible: number;
  moderateEligible: number;
  highRiskFlagged: number;
  stressIndex: number;
  sectorStats: SectorStat[];
}

export interface ProfilerSnapshot {
  version: 'a2-v1-unoptimized' | 'a2-v2-optimized';
  commits: number;
  lastActualMs: number;
  lastBaseMs: number;
  avgActualMs: number;
  maxActualMs: number;
  rowRenders: number;
  domNodes: number;
  summaryComputations: number;
}
