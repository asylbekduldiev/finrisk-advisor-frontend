import {
  createAsyncThunk,
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import { domainEvents, type AsyncStatus } from '@shared';
import { projectsApi } from '../api/projectsApi';
import type {
  CreateWorkflowTaskInput,
  ResearchProject,
  WorkflowStatus,
  WorkflowTask,
} from './types';

export interface ProjectsState {
  projects: ResearchProject[];
  tasks: WorkflowTask[];
  selectedProjectId: string | 'all';
  status: AsyncStatus;
  mutationStatus: AsyncStatus;
  error: string | null;
  currentRequestId: string | null;
}

const initialState: ProjectsState = {
  projects: [],
  tasks: [],
  selectedProjectId: 'all',
  status: 'idle',
  mutationStatus: 'idle',
  error: null,
  currentRequestId: null,
};

interface WithProjectsState {
  projects: ProjectsState;
}

export const fetchProjectsWorkspace = createAsyncThunk(
  'projects/fetchWorkspace',
  async (_, { signal, rejectWithValue }) => {
    try {
      return await projectsApi.fetchWorkspace(signal);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : 'Failed to load research projects',
      );
    }
  },
);

export const createWorkflowTaskAsync = createAsyncThunk(
  'projects/createTask',
  async (
    input: CreateWorkflowTaskInput,
    { dispatch, getState, signal, rejectWithValue },
  ) => {
    try {
      const state = getState() as WithProjectsState;
      const created = await projectsApi.createTask(
        input,
        state.projects.tasks,
        signal,
      );
      const project = state.projects.projects.find(
        (p) => p.id === created.projectId,
      );
      dispatch(
        domainEvents.workflowTaskCreated({
          taskId: created.id,
          projectTitle: project?.name ?? 'Research Workspace',
          title: created.title,
          ticker: created.ticker,
          priority: created.priority,
          assignee: created.assignee,
        }),
      );
      return created;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to create task',
      );
    }
  },
);

export const updateWorkflowTaskStatusAsync = createAsyncThunk(
  'projects/updateTaskStatus',
  async (
    payload: { taskId: string; nextStatus: WorkflowStatus },
    { dispatch, getState, signal, rejectWithValue },
  ) => {
    try {
      const state = getState() as WithProjectsState;
      const existing = state.projects.tasks.find(
        (t) => t.id === payload.taskId,
      );
      if (!existing) return rejectWithValue('Task not found');

      const result = await projectsApi.updateTaskStatus(
        payload.taskId,
        payload.nextStatus,
        state.projects.tasks,
        signal,
      );

      dispatch(
        domainEvents.workflowTaskStatusChanged({
          taskId: existing.id,
          title: existing.title,
          ticker: existing.ticker,
          previousStatus: existing.status,
          nextStatus: payload.nextStatus,
        }),
      );

      return result;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to update task',
      );
    }
  },
);

const projectsSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    selectProject(state, action: PayloadAction<string | 'all'>) {
      state.selectedProjectId = action.payload;
    },
    clearProjectsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProjectsWorkspace.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchProjectsWorkspace.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = 'succeeded';
        state.projects = action.payload.projects;
        state.tasks = action.payload.tasks;
        state.currentRequestId = null;
      })
      .addCase(fetchProjectsWorkspace.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        if (action.meta.aborted) return;
        state.status = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Workflow load error';
        state.currentRequestId = null;
      })
      .addCase(createWorkflowTaskAsync.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(createWorkflowTaskAsync.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.tasks.unshift(action.payload);
      })
      .addCase(createWorkflowTaskAsync.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Task creation failed';
      })
      .addCase(updateWorkflowTaskStatusAsync.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(updateWorkflowTaskStatusAsync.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        const target = state.tasks.find((t) => t.id === action.payload.taskId);
        if (target) {
          target.status = action.payload.nextStatus;
          target.updatedAt = action.payload.updatedAt;
        }
      })
      .addCase(updateWorkflowTaskStatusAsync.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Task status update failed';
      });
  },
});

export const { selectProject, clearProjectsError } = projectsSlice.actions;
export const projectsReducer = projectsSlice.reducer;

export const selectProjectsSlice = (state: WithProjectsState) => state.projects;

export const selectAllResearchProjects = (state: WithProjectsState) =>
  state.projects.projects;

export const selectAllWorkflowTasks = (state: WithProjectsState) =>
  state.projects.tasks;

export const selectSelectedProjectId = (state: WithProjectsState) =>
  state.projects.selectedProjectId;

export const selectScopedWorkflowTasks = createSelector(
  [selectAllWorkflowTasks, selectSelectedProjectId],
  (tasks, projectId) =>
    projectId === 'all'
      ? tasks
      : tasks.filter((t) => t.projectId === projectId),
);

export const selectWorkflowSummary = createSelector(
  [selectAllWorkflowTasks],
  (tasks) => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const todo = total - done - inProgress;
    return { total, todo, inProgress, done };
  },
);
