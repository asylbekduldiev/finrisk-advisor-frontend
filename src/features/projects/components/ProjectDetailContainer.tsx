import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { ArrowLeft, FolderKanban } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, Skeleton, formatRelativeTime } from '@shared';
import {
  fetchProjectsWorkspace,
  selectAllResearchProjects,
  selectProjectsSlice,
  updateWorkflowTaskStatusAsync,
} from '../model/projectsSlice';
import type { WorkflowStatus } from '../model/types';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

const NEXT_STATUS: Record<WorkflowStatus, { target: WorkflowStatus; label: string }> = {
  todo: { target: 'in_progress', label: 'Start Review →' },
  in_progress: { target: 'done', label: 'Approve ✓' },
  done: { target: 'todo', label: 'Reopen ↺' },
};

/**
 * Dynamic Route Page: `/projects/:projectId`
 * Protected by `<RequireRole allowedRoles={['admin', 'manager']} />`.
 */
export function ProjectDetailContainer() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const dispatch = useDispatch<AnyDispatch>();
  const slice = useSelector(selectProjectsSlice);
  const projects = useSelector(selectAllResearchProjects);

  useEffect(() => {
    if (slice.status === 'idle') {
      const p = dispatch(fetchProjectsWorkspace());
      return () => p.abort();
    }
    return undefined;
  }, [dispatch, slice.status]);

  const project = projects.find((p) => p.id === projectId);
  const projectTasks = slice.tasks.filter((t) => t.projectId === projectId);

  return (
    <div className="stack-md">
      <div className="row-between">
        <div className="row-gap">
          <Link to="/projects" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to All Projects
          </Link>
          <Badge tone="info">Dynamic Param :projectId = {projectId}</Badge>
          <Badge tone="warning">MANAGER &amp; ADMIN ONLY</Badge>
        </div>
        <div className="row-gap" style={{ gap: 6 }}>
          {projects.map((p) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className={`btn btn-sm ${p.id === projectId ? 'btn-primary' : 'btn-secondary'}`}
              style={{ textDecoration: 'none' }}
            >
              {p.code}
            </Link>
          ))}
        </div>
      </div>

      {slice.status === 'loading' && !project ? (
        <Card title="Loading project brief...">
          <div className="stack-sm">
            <Skeleton height={32} width="50%" />
            <Skeleton height={90} />
          </div>
        </Card>
      ) : !project ? (
        <ErrorBanner
          title={`Research project "${projectId}" not found`}
          message="Verify the project ID in the URL or return to the Projects Kanban board."
          onRetry={() => dispatch(fetchProjectsWorkspace())}
        />
      ) : (
        <>
          <Card>
            <div className="row-between">
              <div>
                <div className="row-gap">
                  <FolderKanban size={18} color="var(--accent-primary)" />
                  <Badge tone="info">{project.code}</Badge>
                  <span className="muted" style={{ fontSize: 12 }}>Lead: {project.lead}</span>
                </div>
                <h1 style={{ margin: '6px 0 4px', fontSize: 21 }}>{project.name}</h1>
                <p className="muted" style={{ margin: 0 }}>{project.objective}</p>
              </div>
              <Badge tone="success">{projectTasks.length} Work Items</Badge>
            </div>
          </Card>

          <Card title="Due-Diligence Tasks in This Research Track">
            <div className="stack-sm">
              {projectTasks.map((task) => {
                if (!task) return null;
                const next = NEXT_STATUS[task.status];
                return (
                  <div
                    key={task.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-subtle)',
                    }}
                    className="row-between"
                  >
                    <div>
                      <div className="row-gap">
                        <strong>{task.title}</strong>
                        <Badge tone={task.priority === 'high' ? 'danger' : task.priority === 'medium' ? 'warning' : 'neutral'}>
                          {task.priority}
                        </Badge>
                        <Badge tone={task.status === 'done' ? 'success' : task.status === 'in_progress' ? 'info' : 'neutral'}>
                          {task.status}
                        </Badge>
                      </div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                        Ticker: <Link to={`/screener/${task.ticker}`} className="mono" style={{ color: 'var(--accent-text)' }}>{task.ticker}</Link> · Due: {task.dueLabel} · Updated {formatRelativeTime(task.updatedAt)}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={slice.mutationStatus === 'loading'}
                      onClick={() =>
                        dispatch(
                          updateWorkflowTaskStatusAsync({
                            taskId: task.id,
                            nextStatus: next.target,
                          }),
                        )
                      }
                    >
                      {next.label}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
