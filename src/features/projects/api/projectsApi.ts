import {
  HttpClientError,
  delay,
  getNetworkMode,
} from '@shared';
import type {
  CreateWorkflowTaskInput,
  ResearchProject,
  WorkflowStatus,
  WorkflowTask,
} from '../model/types';

const STORAGE_KEY = 'finrisk.projects.tasks_v2';

const SEED_PROJECTS: ResearchProject[] = [
  {
    id: 'prj-rebal',
    code: 'REBAL',
    name: 'Q4 Fiduciary Rebalancing',
    lead: 'Duldiyev Assylbek',
    objective:
      'Keep weighted portfolio R_pred strictly beneath active investor risk ceilings.',
  },
  {
    id: 'prj-xai',
    code: 'XAI',
    name: 'Neural Ensemble Risk Audit',
    lead: 'Ali Sadykov',
    objective:
      'Validate LSTM technical volatility, FinBERT sentiment weights, and XGBoost factors.',
  },
  {
    id: 'prj-kase',
    code: 'KASE',
    name: 'Kazakhstan Equities & Bonds',
    lead: 'Timur Bagdat',
    objective:
      'Track Kaspi.kz (KSPI), KazMunayGas (KMGZ), and Sovereign Eurobond yields.',
  },
];

const SEED_TASKS: WorkflowTask[] = [
  {
    id: 'wf-1',
    projectId: 'prj-xai',
    ticker: 'NVDA',
    title: 'Review FinBERT sentiment spike (-0.68) impact on R_pred 0.42',
    status: 'in_progress',
    priority: 'high',
    assignee: 'Duldiyev Assylbek',
    dueLabel: 'Today',
    updatedAt: new Date(Date.now() - 25 * 60_000).toISOString(),
  },
  {
    id: 'wf-2',
    projectId: 'prj-kase',
    ticker: 'KSPI',
    title: 'Approve +$5,000 dividend-yield overweight allocation in FinTech',
    status: 'done',
    priority: 'medium',
    assignee: 'Duldiyev Assylbek',
    dueLabel: 'Completed',
    updatedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  },
  {
    id: 'wf-3',
    projectId: 'prj-rebal',
    ticker: 'KZBOND_10Y',
    title: 'Verify sovereign Eurobond anchor weight for Conservative ceiling (≤0.28)',
    status: 'todo',
    priority: 'high',
    assignee: 'Ali Sadykov',
    dueLabel: 'Tomorrow',
    updatedAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
  },
  {
    id: 'wf-4',
    projectId: 'prj-rebal',
    ticker: 'BTC-ETF',
    title: 'Confirm automated hard-block for Moderate & Conservative tiers',
    status: 'done',
    priority: 'high',
    assignee: 'Timur Bagdat',
    dueLabel: 'Completed',
    updatedAt: new Date(Date.now() - 6 * 3_600_000).toISOString(),
  },
  {
    id: 'wf-5',
    projectId: 'prj-xai',
    ticker: 'AAPL',
    title: 'Calibrate Sharpe 1.82 confidence interval in Hybrid scoring matrix',
    status: 'in_progress',
    priority: 'medium',
    assignee: 'Duldiyev Assylbek',
    dueLabel: 'In 2 days',
    updatedAt: new Date(Date.now() - 9 * 3_600_000).toISOString(),
  },
  {
    id: 'wf-6',
    projectId: 'prj-kase',
    ticker: 'KMGZ',
    title: 'Assess Trans-Caspian pipeline catalyst on Energy sector beta',
    status: 'todo',
    priority: 'low',
    assignee: 'Timur Bagdat',
    dueLabel: 'This week',
    updatedAt: new Date(Date.now() - 14 * 3_600_000).toISOString(),
  },
];

function loadPersistedTasks(): WorkflowTask[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_TASKS;
    const parsed = JSON.parse(raw) as WorkflowTask[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_TASKS;
  } catch {
    return SEED_TASKS;
  }
}

function persistTasks(tasks: WorkflowTask[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage limits
  }
}

async function runSimulatedTransport(
  label: string,
  signal?: AbortSignal,
): Promise<void> {
  const mode = getNetworkMode();
  await delay(mode === 'slow' ? 1350 : 220, signal);
  if (mode === 'error') {
    throw new HttpClientError(
      `Simulated 503 outage on ${label}. Switch API Sim to Normal and click Retry.`,
      'SIMULATED_OUTAGE',
      503,
      true,
    );
  }
}

export const projectsApi = {
  async fetchWorkspace(
    signal?: AbortSignal,
  ): Promise<{ projects: ResearchProject[]; tasks: WorkflowTask[] }> {
    await runSimulatedTransport('GET /workflow/projects', signal);
    return {
      projects: SEED_PROJECTS,
      tasks: loadPersistedTasks(),
    };
  },

  async createTask(
    input: CreateWorkflowTaskInput,
    currentTasks: WorkflowTask[],
    signal?: AbortSignal,
  ): Promise<WorkflowTask> {
    await runSimulatedTransport('POST /workflow/tasks', signal);
    const created: WorkflowTask = {
      id: `wf-${Date.now().toString(36)}`,
      projectId: input.projectId,
      ticker: input.ticker.trim().toUpperCase() || 'PORTFOLIO',
      title: input.title.trim(),
      status: 'todo',
      priority: input.priority,
      assignee: input.assignee.trim() || 'Duldiyev Assylbek',
      dueLabel: input.dueLabel.trim() || 'This week',
      updatedAt: new Date().toISOString(),
    };
    persistTasks([created, ...currentTasks]);
    return created;
  },

  async updateTaskStatus(
    taskId: string,
    nextStatus: WorkflowStatus,
    currentTasks: WorkflowTask[],
    signal?: AbortSignal,
  ): Promise<{ taskId: string; nextStatus: WorkflowStatus; updatedAt: string }> {
    await runSimulatedTransport(`PATCH /workflow/tasks/${taskId}`, signal);
    const updatedAt = new Date().toISOString();
    const updated = currentTasks.map((t) =>
      t.id === taskId ? { ...t, status: nextStatus, updatedAt } : t,
    );
    persistTasks(updated);
    return { taskId, nextStatus, updatedAt };
  },
};
