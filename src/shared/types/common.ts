export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export type NetworkMode = 'normal' | 'slow' | 'error';

export type DataOrigin = 'live' | 'fallback';

export type RiskTolerance = 'conservative' | 'moderate' | 'aggressive';

export const RISK_CEILINGS: Record<RiskTolerance, number> = {
  conservative: 0.28,
  moderate: 0.58,
  aggressive: 1.0,
};

export interface ApiError {
  code: string;
  message: string;
  status?: number;
}
