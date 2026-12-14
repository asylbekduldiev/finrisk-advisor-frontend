import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { useWorkflowFilters } from '../hooks/useWorkflowFilters';
import {
  clearProjectsError,
  createWorkflowTaskAsync,
  fetchProjectsWorkspace,
  selectAllResearchProjects,
  selectProject,
  selectProjectsSlice,
  selectScopedWorkflowTasks,
  selectSelectedProjectId,
  updateWorkflowTaskStatusAsync,
} from '../model/projectsSlice';
import type { CreateWorkflowTaskInput, WorkflowStatus } from '../model/types';
import { CreateTaskModal } from './CreateTaskModal';
import { ProjectsBoardView } from './ProjectsBoardView';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

interface ProjectsContainerProps {
  currentUserName: string;
}

export function ProjectsContainer({ currentUserName }: ProjectsContainerProps) {
  const dispatch = useDispatch<AnyDispatch>();
  const slice = useSelector(selectProjectsSlice);
  const projects = useSelector(selectAllResearchProjects);
  const selectedProjectId = useSelector(selectSelectedProjectId);
  const scopedTasks = useSelector(selectScopedWorkflowTasks);

  const [modalOpen, setModalOpen] = useState(false);

  const {
    searchQuery,
    setSearchQuery,
    priorityFilter,
    setPriorityFilter,
    filteredTasks,
  } = useWorkflowFilters(scopedTasks);

  useEffect(() => {
    if (slice.status === 'idle') {
      const p = dispatch(fetchProjectsWorkspace());
      return () => p.abort();
    }
    return undefined;
  }, [dispatch, slice.status]);

  const handleRefresh = useCallback(() => {
    dispatch(clearProjectsError());
    dispatch(fetchProjectsWorkspace());
  }, [dispatch]);

  const handleCreate = useCallback(
    async (input: CreateWorkflowTaskInput) => {
      const result = await dispatch(createWorkflowTaskAsync(input));
      if (createWorkflowTaskAsync.fulfilled.match(result)) {
        setModalOpen(false);
      }
    },
    [dispatch],
  );

  const handleAdvance = useCallback(
    (taskId: string, nextStatus: WorkflowStatus) => {
      dispatch(updateWorkflowTaskStatusAsync({ taskId, nextStatus }));
    },
    [dispatch],
  );

  return (
    <>
      <ProjectsBoardView
        projects={projects}
        tasks={filteredTasks}
        selectedProjectId={selectedProjectId}
        searchQuery={searchQuery}
        priorityFilter={priorityFilter}
        status={slice.status}
        mutationStatus={slice.mutationStatus}
        error={slice.error}
        onSelectProject={(id) => dispatch(selectProject(id))}
        onSearchChange={setSearchQuery}
        onPriorityChange={setPriorityFilter}
        onAdvanceStatus={handleAdvance}
        onOpenCreate={() => setModalOpen(true)}
        onRefresh={handleRefresh}
      />

      <CreateTaskModal
        open={modalOpen}
        projects={projects}
        defaultProjectId={
          selectedProjectId === 'all'
            ? (projects[0]?.id ?? 'prj-rebal')
            : selectedProjectId
        }
        defaultAssignee={currentUserName}
        submitting={slice.mutationStatus === 'loading'}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />
    </>
  );
}
