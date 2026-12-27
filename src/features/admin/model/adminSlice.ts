import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AsyncStatus, DataOrigin, UserRole } from '@shared';
import {
  adminApi,
  type AdminUserRecord,
  type SystemAuditSnapshot,
} from '../api/adminApi';

export interface AdminState {
  users: AdminUserRecord[];
  usersStatus: AsyncStatus;
  usersOrigin: DataOrigin;
  audit: SystemAuditSnapshot | null;
  auditStatus: AsyncStatus;
  mutationStatus: AsyncStatus;
  error: string | null;
}

const initialState: AdminState = {
  users: [],
  usersStatus: 'idle',
  usersOrigin: 'live',
  audit: null,
  auditStatus: 'idle',
  mutationStatus: 'idle',
  error: null,
};

export const fetchAdminUsersAsync = createAsyncThunk<
  { users: AdminUserRecord[]; origin: DataOrigin },
  void,
  { rejectValue: string }
>('admin/fetchUsers', async (_, { signal, rejectWithValue }) => {
  try {
    return await adminApi.fetchUsers(signal);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
    return rejectWithValue(
      err instanceof Error ? err.message : 'Failed to load user directory',
    );
  }
});

export const updateUserRoleAsync = createAsyncThunk<
  { id: string; role: UserRole; origin: DataOrigin },
  { userId: string; role: UserRole },
  { rejectValue: string }
>('admin/updateUserRole', async ({ userId, role }, { signal, rejectWithValue }) => {
  try {
    return await adminApi.updateUserRole(userId, role, signal);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
    return rejectWithValue(
      err instanceof Error ? err.message : 'Failed to update user role',
    );
  }
});

export const fetchAdminAuditAsync = createAsyncThunk<
  SystemAuditSnapshot,
  void,
  { rejectValue: string }
>('admin/fetchAudit', async (_, { signal, rejectWithValue }) => {
  try {
    return await adminApi.fetchAudit(signal);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
    return rejectWithValue(
      err instanceof Error ? err.message : 'Failed to load system audit telemetry',
    );
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearAdminError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminUsersAsync.pending, (state) => {
        state.usersStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAdminUsersAsync.fulfilled, (state, action) => {
        state.users = action.payload.users;
        state.usersOrigin = action.payload.origin;
        state.usersStatus = 'succeeded';
      })
      .addCase(fetchAdminUsersAsync.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.usersStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? 'Failed to fetch users';
      })
      .addCase(updateUserRoleAsync.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(updateUserRoleAsync.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        const target = state.users.find((u) => u.id === action.payload.id);
        if (target) {
          target.role = action.payload.role;
        }
      })
      .addCase(updateUserRoleAsync.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.mutationStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? 'Role update failed';
      })
      .addCase(fetchAdminAuditAsync.pending, (state) => {
        state.auditStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAdminAuditAsync.fulfilled, (state, action) => {
        state.audit = action.payload;
        state.auditStatus = 'succeeded';
      })
      .addCase(fetchAdminAuditAsync.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.auditStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? 'Audit fetch failed';
      });
  },
});

export const { clearAdminError } = adminSlice.actions;
export const adminReducer = adminSlice.reducer;
export const selectAdminSlice = (state: unknown): AdminState =>
  (state as { admin: AdminState }).admin;
