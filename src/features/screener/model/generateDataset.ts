import type { PricePoint, ScreenerInstrument } from './types';

export const SCREENER_SECTORS = [
  'FinTech',
  'Technology',
  'Energy',
  'Sovereign Debt',
  'Banking',
  'Healthcare',
  'Precious Metals',
  'Industrials',
  'Digital Assets',
  'Utilities',
] as const;

const EXCHANGES = ['NASDAQ', 'NYSE', 'KASE', 'LSE', 'XETRA', 'AIX'] as const;
const ASSET_CLASSES: ScreenerInstrument['assetClass'][] = [
  'Equity',
  'ETF',
  'Sovereign Bond',
  'Corp Bond',
];

const PREFIXES = [
  'Kaz', 'Alatau', 'Eurasia', 'Steppe', 'Nordic', 'Apex', 'Quantum', 'Vanguard',
  'Atlas', 'Meridian', 'Helios', 'Stratos', 'Caspian', 'Aether', 'Vertex',
  'Solstice', 'Cobalt', 'Horizon', 'Zenith', 'Aegis',
];

const SUFFIXES = [
  'Holdings', 'Capital', 'Systems', 'Energy', 'Financial', 'Dynamics',
  'Technologies', 'BioLabs', 'Resources', 'Ventures', 'Trust ETF', 'Treasury',
  'Industries', 'Grid', 'Payments',
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function createRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ANCHOR_INSTRUMENTS: Omit<ScreenerInstrument, 'priceHistory'>[] = [
  { id: 'inst-0001', ticker: 'KSPI', name: 'Kaspi.kz JSC', sector: 'FinTech', exchange: 'KASE', assetClass: 'Equity', price: 118.5, changePct: 2.34, marketCapB: 21.4, predictedRiskScore: 0.22, lstmVol: 0.18, finbertSentiment: 0.2, xgboostFund: 0.15, sharpeRatio: 1.75, var95: 0.038, beta: 0.92 },
  { id: 'inst-0002', ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology', exchange: 'NASDAQ', assetClass: 'Equity', price: 138.8, changePct: -1.85, marketCapB: 3410.0, predictedRiskScore: 0.42, lstmVol: 0.38, finbertSentiment: 0.55, xgboostFund: 0.32, sharpeRatio: 1.48, var95: 0.072, beta: 1.72 },
  { id: 'inst-0003', ticker: 'AAPL', name: 'Apple Inc.', sector: 'Technology', exchange: 'NASDAQ', assetClass: 'Equity', price: 234.5, changePct: 0.94, marketCapB: 3550.0, predictedRiskScore: 0.18, lstmVol: 0.15, finbertSentiment: 0.22, xgboostFund: 0.12, sharpeRatio: 1.82, var95: 0.028, beta: 1.12 },
  { id: 'inst-0004', ticker: 'KZBOND', name: 'Kazakhstan Sovereign Eurobond 10Y', sector: 'Sovereign Debt', exchange: 'AIX', assetClass: 'Sovereign Bond', price: 98.4, changePct: 0.28, marketCapB: 12.5, predictedRiskScore: 0.11, lstmVol: 0.09, finbertSentiment: 0.12, xgboostFund: 0.11, sharpeRatio: 1.44, var95: 0.014, beta: 0.24 },
  { id: 'inst-0005', ticker: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology', exchange: 'NASDAQ', assetClass: 'Equity', price: 446.2, changePct: 1.12, marketCapB: 3320.0, predictedRiskScore: 0.21, lstmVol: 0.19, finbertSentiment: 0.23, xgboostFund: 0.16, sharpeRatio: 1.79, var95: 0.032, beta: 0.98 },
  { id: 'inst-0006', ticker: 'KMGZ', name: 'KazMunayGas NC JSC', sector: 'Energy', exchange: 'KASE', assetClass: 'Equity', price: 34.9, changePct: 1.46, marketCapB: 16.8, predictedRiskScore: 0.36, lstmVol: 0.34, finbertSentiment: 0.39, xgboostFund: 0.31, sharpeRatio: 1.31, var95: 0.052, beta: 1.08 },
  { id: 'inst-0007', ticker: 'GLD', name: 'SPDR Gold Shares ETF', sector: 'Precious Metals', exchange: 'NYSE', assetClass: 'ETF', price: 256.3, changePct: 0.62, marketCapB: 72.4, predictedRiskScore: 0.16, lstmVol: 0.14, finbertSentiment: 0.17, xgboostFund: 0.15, sharpeRatio: 1.52, var95: 0.024, beta: 0.15 },
  { id: 'inst-0008', ticker: 'IBIT', name: 'iShares Bitcoin Trust ETF', sector: 'Digital Assets', exchange: 'NASDAQ', assetClass: 'ETF', price: 68.4, changePct: 4.18, marketCapB: 54.2, predictedRiskScore: 0.76, lstmVol: 0.82, finbertSentiment: 0.71, xgboostFund: 0.68, sharpeRatio: 1.62, var95: 0.128, beta: 2.35 },
];

function buildPriceHistory(basePrice: number, risk: number, rng: () => number): PricePoint[] {
  let cursor = basePrice * (0.82 + rng() * 0.18);
  return MONTHS.map((month, idx) => {
    const drift = (rng() - 0.46) * risk * 0.18;
    cursor = Math.max(2, cursor * (1 + drift));
    return {
      month,
      price: Number((idx === MONTHS.length - 1 ? basePrice : cursor).toFixed(2)),
      volatility: Number((risk * (0.8 + rng() * 0.4)).toFixed(3)),
    };
  });
}

export function generateScreenerDataset(count = 2500): ScreenerInstrument[] {
  const rng = createRng(20260321);
  const items: ScreenerInstrument[] = ANCHOR_INSTRUMENTS.map((anchor) => ({
    ...anchor,
    priceHistory: buildPriceHistory(anchor.price, anchor.predictedRiskScore, rng),
  }));

  for (let i = items.length; i < count; i++) {
    const sector = SCREENER_SECTORS[i % SCREENER_SECTORS.length];
    const exchange = EXCHANGES[(i * 7) % EXCHANGES.length];
    const assetClass =
      sector === 'Sovereign Debt'
        ? 'Sovereign Bond'
        : ASSET_CLASSES[(i * 3) % ASSET_CLASSES.length];
    const prefix = PREFIXES[(i * 11) % PREFIXES.length];
    const suffix = SUFFIXES[(i * 13 + Math.floor(i / 20)) % SUFFIXES.length];
    const tickerCode = `${prefix.slice(0, 2).toUpperCase()}${suffix.slice(0, 1).toUpperCase()}${String(i).padStart(3, '0')}`;

    const baseRisk =
      sector === 'Sovereign Debt'
        ? 0.08 + rng() * 0.16
        : sector === 'Digital Assets'
          ? 0.55 + rng() * 0.4
          : 0.12 + rng() * 0.68;

    const lstmVol = Number(Math.min(0.99, Math.max(0.05, baseRisk + (rng() - 0.5) * 0.14)).toFixed(2));
    const finbertSentiment = Number(Math.min(0.99, Math.max(0.05, baseRisk + (rng() - 0.5) * 0.18)).toFixed(2));
    const xgboostFund = Number(Math.min(0.99, Math.max(0.05, baseRisk + (rng() - 0.5) * 0.12)).toFixed(2));
    const predictedRiskScore = Number((lstmVol * 0.35 + finbertSentiment * 0.35 + xgboostFund * 0.3).toFixed(2));
    const price = Number((12 + rng() * 480).toFixed(2));
    const changePct = Number(((rng() - 0.48) * 9.5).toFixed(2));
    const sharpeRatio = Number((0.45 + (1 - predictedRiskScore * 0.55) * 1.65 + rng() * 0.35).toFixed(2));

    items.push({
      id: `inst-${String(i + 1).padStart(4, '0')}`,
      ticker: tickerCode,
      name: `${prefix} ${suffix} #${i + 1}`,
      sector,
      exchange,
      assetClass,
      price,
      changePct,
      marketCapB: Number((0.8 + rng() * 380).toFixed(1)),
      predictedRiskScore,
      lstmVol,
      finbertSentiment,
      xgboostFund,
      sharpeRatio,
      var95: Number((predictedRiskScore * 0.16).toFixed(3)),
      beta: Number((0.25 + predictedRiskScore * 2.1).toFixed(2)),
      priceHistory: buildPriceHistory(price, predictedRiskScore, rng),
    });
  }

  return items;
}

export const SCREENER_DATASET_2500: ScreenerInstrument[] = generateScreenerDataset(2500);
