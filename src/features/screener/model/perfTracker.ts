import type { ProfilerSnapshot } from './types';

declare global {
  interface Window {
    __FINRISK_PERF__?: ProfilerSnapshot;
  }
}

export const screenerPerfTracker = {
  commits: 0,
  totalActualMs: 0,
  lastActualMs: 0,
  lastBaseMs: 0,
  maxActualMs: 0,
  rowRenders: 0,
  summaryComputations: 0,

  reset() {
    this.commits = 0;
    this.totalActualMs = 0;
    this.lastActualMs = 0;
    this.lastBaseMs = 0;
    this.maxActualMs = 0;
    this.rowRenders = 0;
    this.summaryComputations = 0;
  },

  recordCommit(
    version: 'a2-v1-unoptimized' | 'a2-v2-optimized',
    actualDuration: number,
    baseDuration: number,
  ): ProfilerSnapshot {
    this.commits += 1;
    this.totalActualMs += actualDuration;
    this.lastActualMs = Number(actualDuration.toFixed(2));
    this.lastBaseMs = Number(baseDuration.toFixed(2));
    this.maxActualMs = Number(Math.max(this.maxActualMs, actualDuration).toFixed(2));

    const snapshot: ProfilerSnapshot = {
      version,
      commits: this.commits,
      lastActualMs: this.lastActualMs,
      lastBaseMs: this.lastBaseMs,
      avgActualMs: Number((this.totalActualMs / this.commits).toFixed(2)),
      maxActualMs: this.maxActualMs,
      rowRenders: this.rowRenders,
      domNodes:
        typeof document !== 'undefined'
          ? document.getElementsByTagName('*').length
          : 0,
      summaryComputations: this.summaryComputations,
    };

    if (typeof window !== 'undefined') {
      window.__FINRISK_PERF__ = snapshot;
    }
    return snapshot;
  },
};
