import { useMemo, useState } from 'react';
import { useDebounce } from '@shared';
import type { TaskPriority, WorkflowTask } from '../model/types';

export function useWorkflowFilters(tasks: WorkflowTask[]) {
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>(
    'all',
  );
  const debouncedQuery = useDebounce(searchQuery, 220);

  const filteredTasks = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesPriority =
        priorityFilter === 'all' || task.priority === priorityFilter;
      const matchesSearch =
        q.length === 0 ||
        task.title.toLowerCase().includes(q) ||
        task.ticker.toLowerCase().includes(q) ||
        task.assignee.toLowerCase().includes(q);
      return matchesPriority && matchesSearch;
    });
  }, [tasks, debouncedQuery, priorityFilter]);

  return {
    searchQuery,
    setSearchQuery,
    priorityFilter,
    setPriorityFilter,
    filteredTasks,
  };
}
