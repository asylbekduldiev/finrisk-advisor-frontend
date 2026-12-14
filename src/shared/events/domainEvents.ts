import { createAction } from '@reduxjs/toolkit';
import type { RiskTolerance } from '../types/common';

export interface InteractionRecordedEvent {
  assetId: string;
  ticker: string;
  assetName: string;
  sector: string;
  interactionType: 'rating' | 'portfolio_add' | 'watchlist' | 'view';
  ratingValue?: number;
  portfolioAmountUsd?: number;
  predictedRiskScore: number;
}

export interface RiskProfileUpdatedEvent {
  fullName: string;
  riskTolerance: RiskTolerance;
  investmentBudget: number;
  preferredSectors: string[];
}

export interface CacheRebuiltEvent {
  totalInteractionCells: number;
  cachedItemPairs: number;
}

export interface WorkflowTaskCreatedEvent {
  taskId: string;
  projectTitle: string;
  title: string;
  ticker: string;
  priority: 'low' | 'medium' | 'high';
  assignee: string;
}

export interface WorkflowTaskStatusChangedEvent {
  taskId: string;
  title: string;
  ticker: string;
  previousStatus: 'todo' | 'in_progress' | 'done';
  nextStatus: 'todo' | 'in_progress' | 'done';
}

/**
 * Decoupled domain events allow all 5 vertical feature slices to stay
 * synchronized via Redux extraReducers with ZERO cross-feature imports.
 */
export const domainEvents = {
  interactionRecorded: createAction<InteractionRecordedEvent>(
    'domain/interactionRecorded',
  ),
  riskProfileUpdated: createAction<RiskProfileUpdatedEvent>(
    'domain/riskProfileUpdated',
  ),
  cacheRebuilt: createAction<CacheRebuiltEvent>('domain/cacheRebuilt'),
  workflowTaskCreated: createAction<WorkflowTaskCreatedEvent>(
    'domain/workflowTaskCreated',
  ),
  workflowTaskStatusChanged: createAction<WorkflowTaskStatusChangedEvent>(
    'domain/workflowTaskStatusChanged',
  ),
};
