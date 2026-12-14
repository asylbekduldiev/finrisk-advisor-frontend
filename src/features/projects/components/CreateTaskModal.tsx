import { useState, type FormEvent } from 'react';
import { Button, Modal } from '@shared';
import type {
  CreateWorkflowTaskInput,
  ResearchProject,
  TaskPriority,
} from '../model/types';

interface CreateTaskModalProps {
  open: boolean;
  projects: ResearchProject[];
  defaultProjectId: string;
  defaultAssignee: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateWorkflowTaskInput) => void;
}

export function CreateTaskModal({
  open,
  projects,
  defaultProjectId,
  defaultAssignee,
  submitting,
  onClose,
  onSubmit,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState('');
  const [ticker, setTicker] = useState('KSPI');
  const [projectId, setProjectId] = useState(
    defaultProjectId || projects[0]?.id || 'prj-rebal',
  );
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [assignee, setAssignee] = useState(defaultAssignee);
  const [dueLabel, setDueLabel] = useState('This week');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      projectId: projectId || projects[0]?.id || 'prj-rebal',
      ticker,
      title,
      priority,
      assignee,
      dueLabel,
    });
    setTitle('');
  };

  return (
    <Modal open={open} title="New Investment Research Task" onClose={onClose}>
      <form onSubmit={handleSubmit} className="stack-md">
        <label className="field-label">
          Task Title
          <input
            className="input"
            placeholder="e.g., Rebalance NVDA position below 0.35 risk limit"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>

        <div className="grid-2">
          <label className="field-label">
            Research Project
            <select
              className="select"
              value={projectId || projects[0]?.id || 'prj-rebal'}
              onChange={(e) => setProjectId(e.target.value)}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.code} — {project.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label">
            Asset Ticker
            <input
              className="input mono"
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="KSPI, NVDA, AAPL..."
            />
          </label>
        </div>

        <div className="grid-3">
          <label className="field-label">
            Priority
            <select
              className="select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>

          <label className="field-label">
            Assignee
            <input
              className="input"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </label>

          <label className="field-label">
            Target Window
            <input
              className="input"
              value={dueLabel}
              onChange={(e) => setDueLabel(e.target.value)}
            />
          </label>
        </div>

        <div className="row-between" style={{ marginTop: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>
            Emits domain/workflowTaskCreated to Analytics &amp; Alerts
          </span>
          <div className="row-gap">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Task'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
