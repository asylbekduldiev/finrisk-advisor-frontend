import type { ScreenerInstrument, ScreenerSummaryMetrics, SectorStat } from './types';

export function computeScreenerSummary(
  instruments: ScreenerInstrument[],
): ScreenerSummaryMetrics {
  const count = instruments.length;
  if (count === 0) {
    return {
      count: 0,
      avgRisk: 0,
      avgSharpe: 0,
      avgVar95: 0,
      conservativeEligible: 0,
      moderateEligible: 0,
      highRiskFlagged: 0,
      stressIndex: 0,
      sectorStats: [],
    };
  }

  let riskSum = 0;
  let sharpeSum = 0;
  let varSum = 0;
  let conservativeEligible = 0;
  let moderateEligible = 0;
  let highRiskFlagged = 0;
  let stressAccum = 0;

  const sectorMap = new Map<
    string,
    { count: number; riskSum: number; sharpeSum: number; capSum: number }
  >();

  for (let i = 0; i < count; i++) {
    const item = instruments[i];
    riskSum += item.predictedRiskScore;
    sharpeSum += item.sharpeRatio;
    varSum += item.var95;

    if (item.predictedRiskScore <= 0.28) conservativeEligible += 1;
    if (item.predictedRiskScore <= 0.58) moderateEligible += 1;
    if (item.predictedRiskScore > 0.58) highRiskFlagged += 1;

    let shock = 0;
    for (let k = 1; k <= 24; k++) {
      shock +=
        Math.sqrt(item.lstmVol * k + item.var95 * 10) *
        (0.4 * item.finbertSentiment + 0.6 * item.beta);
    }
    stressAccum += shock / 24;

    const bucket = sectorMap.get(item.sector) ?? {
      count: 0,
      riskSum: 0,
      sharpeSum: 0,
      capSum: 0,
    };
    bucket.count += 1;
    bucket.riskSum += item.predictedRiskScore;
    bucket.sharpeSum += item.sharpeRatio;
    bucket.capSum += item.marketCapB;
    sectorMap.set(item.sector, bucket);
  }

  const sectorStats: SectorStat[] = Array.from(sectorMap.entries())
    .map(([sector, b]) => ({
      sector,
      count: b.count,
      avgRisk: Number((b.riskSum / b.count).toFixed(3)),
      avgSharpe: Number((b.sharpeSum / b.count).toFixed(2)),
      totalMarketCapB: Number(b.capSum.toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    count,
    avgRisk: Number((riskSum / count).toFixed(3)),
    avgSharpe: Number((sharpeSum / count).toFixed(2)),
    avgVar95: Number(((varSum / count) * 100).toFixed(2)),
    conservativeEligible,
    moderateEligible,
    highRiskFlagged,
    stressIndex: Number((stressAccum / count).toFixed(2)),
    sectorStats,
  };
}
