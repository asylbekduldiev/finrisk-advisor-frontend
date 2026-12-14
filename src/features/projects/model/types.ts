export type WorkflowStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface ResearchProject {
  id: string;
  code: string;
  name: string;
  lead: string;
  objective: string;
}

export interface WorkflowTask {
  id: string;
  projectId: string;
  ticker: string;
  title: string;
  status: WorkflowStatus;
  priority: TaskPriority;
  assignee: string;
  dueLabel: string;
  updatedAt: string;
}

export interface CreateWorkflowTaskInput {
  projectId: string;
  ticker: string;
  title: string;
  priority: TaskPriority;
  assignee: string;
  dueLabel: string;
}
