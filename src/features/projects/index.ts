export { ProjectsContainer } from './components/ProjectsContainer';
export {
  projectsReducer,
  fetchProjectsWorkspace,
  selectWorkflowSummary,
} from './model/projectsSlice';
export type {
  ResearchProject,
  WorkflowTask,
  WorkflowStatus,
  TaskPriority,
} from './model/types';
