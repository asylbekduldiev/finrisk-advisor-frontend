import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Skeleton,
  formatRelativeTime,
  type AsyncStatus,
  type BadgeTone,
} from '@shared';
import type {
  ResearchProject,
  TaskPriority,
  WorkflowStatus,
  WorkflowTask,
} from '../model/types';

const COLUMNS: { status: WorkflowStatus; label: string; tone: BadgeTone }[] = [
  { status: 'todo', label: 'Due Diligence / Backlog', tone: 'neutral' },
  { status: 'in_progress', label: 'Risk Review In Progress', tone: 'info' },
  { status: 'done', label: 'Approved / Executed', tone: 'success' },
];

const PRIORITY_TONE: Record<TaskPriority, BadgeTone> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

const NEXT_STEP: Record<WorkflowStatus, { target: WorkflowStatus; label: string }> =
  {
    todo: { target: 'in_progress', label: 'Start Review →' },
    in_progress: { target: 'done', label: 'Approve ✓' },
    done: { target: 'todo', label: 'Reopen ↺' },
  };

interface ProjectsBoardViewProps {
  projects: ResearchProject[];
  tasks: WorkflowTask[];
  selectedProjectId: string | 'all';
  searchQuery: string;
  priorityFilter: TaskPriority | 'all';
  status: AsyncStatus;
  mutationStatus: AsyncStatus;
  error: string | null;
  onSelectProject: (id: string | 'all') => void;
  onSearchChange: (q: string) => void;
  onPriorityChange: (p: TaskPriority | 'all') => void;
  onAdvanceStatus: (taskId: string, nextStatus: WorkflowStatus) => void;
  onOpenCreate: () => void;
  onRefresh: () => void;
}

/**
 * Pure Presentational View for Investment Research Projects & Kanban Task Management.
 */
export function ProjectsBoardView({
  projects,
  tasks,
  selectedProjectId,
  searchQuery,
  priorityFilter,
  status,
  mutationStatus,
  error,
  onSelectProject,
  onSearchChange,
  onPriorityChange,
  onAdvanceStatus,
  onOpenCreate,
  onRefresh,
}: ProjectsBoardViewProps) {
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const isInitialLoading = status === 'loading' && tasks.length === 0;

  return (
    <div className="stack-md">
      {error && (
        <ErrorBanner
          title="Research Workflow Error"
          message={error}
          onRetry={onRefresh}
        />
      )}

      {/* Project Overview Cards */}
      <div className="grid-3">
        {projects.map((project) => {
          const active = selectedProjectId === project.id;
          return (
            <button
              key={project.id}
              type="button"
              onClick={() => onSelectProject(active ? 'all' : project.id)}
              className="card card-interactive"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: active ? 'var(--accent-primary)' : undefined,
                background: active ? 'var(--accent-soft)' : undefined,
              }}
            >
              <div className="row-between" style={{ marginBottom: 8 }}>
                <Badge tone={active ? 'info' : 'neutral'}>{project.code}</Badge>
                <span className="muted" style={{ fontSize: 11.5 }}>
                  Lead: {project.lead}
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                {project.name}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                {project.objective}
              </div>
              <div style={{ marginTop: 10 }}>
                <Link
                  to={`/projects/${project.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="mono"
                  style={{ fontSize: 11.5, color: 'var(--accent-text)', textDecoration: 'none', fontWeight: 600 }}
                >
                  Open Brief (/projects/{project.id}) →
                </Link>
              </div>
            </button>
          );
        })}
      </div>

      <Card
        title="Portfolio Research & Risk Review Board"
        subtitle="Encapsulated Projects/Tasks slice · Mutations emit decoupled domainEvents to Analytics & Alerts."
        actions={
          <>
            {selectedProjectId !== 'all' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onSelectProject('all')}
              >
                Show All Projects
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={status === 'loading'}
              onClick={onRefresh}
            >
              {status === 'loading' ? 'Syncing...' : 'Refresh'}
            </Button>
            <Button size="sm" onClick={onOpenCreate}>
              + New Research Task
            </Button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <input
              className="input"
              type="search"
              placeholder="Search task title, ticker (NVDA, KSPI), or analyst (220ms debounced)..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <div className="row-gap">
              <span className="muted" style={{ fontSize: 12.5 }}>
                Priority:
              </span>
              {(['all', 'high', 'medium', 'low'] as const).map((level) => (
                <Button
                  key={level}
                  size="sm"
                  variant={priorityFilter === level ? 'primary' : 'secondary'}
                  onClick={() => onPriorityChange(level)}
                >
                  {level === 'all'
                    ? 'All'
                    : level[0].toUpperCase() + level.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {isInitialLoading ? (
            <div className="grid-3">
              {[0, 1, 2].map((col) => (
                <div key={col} className="kanban-column">
                  <Skeleton height={20} width="55%" />
                  <Skeleton height={104} />
                  <Skeleton height={104} />
                </div>
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <EmptyState
              title="No matching research tasks"
              description="Clear filters or create a new due-diligence / rebalancing task."
              action={
                <Button size="sm" onClick={onOpenCreate}>
                  + Create Task
                </Button>
              }
            />
          ) : (
            <div className="grid-3">
              {COLUMNS.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col.status);
                return (
                  <div key={col.status} className="kanban-column">
                    <div className="row-between">
                      <strong style={{ fontSize: 13 }}>{col.label}</strong>
                      <Badge tone={col.tone}>{colTasks.length}</Badge>
                    </div>

                    {colTasks.map((task) => {
                      const proj = projectById.get(task.projectId);
                      const next = NEXT_STEP[task.status];
                      return (
                        <article key={task.id} className="task-card">
                          <div className="row-between">
                            <div className="row-gap">
                              <Badge tone="info">{task.ticker}</Badge>
                              <span className="mono muted" style={{ fontSize: 11 }}>
                                {proj?.code ?? 'WORK'}
                              </span>
                            </div>
                            <Badge tone={PRIORITY_TONE[task.priority]}>
                              {task.priority}
                            </Badge>
                          </div>

                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                            {task.title}
                          </div>

                          <div className="row-between" style={{ marginTop: 2 }}>
                            <span className="muted" style={{ fontSize: 11.5 }}>
                              {task.assignee} · {formatRelativeTime(task.updatedAt)}
                            </span>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={mutationStatus === 'loading'}
                              onClick={() =>
                                onAdvanceStatus(task.id, next.target)
                              }
                            >
                              {next.label}
                            </Button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
