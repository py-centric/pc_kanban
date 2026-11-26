import {
  ColumnDefinition,
  ColumnId,
  DueFilter,
  FilterState,
  Priority,
  PriorityMeta,
  Task,
} from '../types/kanban';

export const COLUMNS: ColumnDefinition[] = [
  {
    id: 'backlog',
    title: 'Backlog',
    description: 'Scoped work queued for upcoming cycles',
    shortcutKey: '1',
  },
  {
    id: 'today',
    title: 'Today',
    description: 'Committed focus items for current day',
    shortcutKey: '2',
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    description: 'Actively being built or reviewed',
    shortcutKey: '3',
  },
  {
    id: 'done',
    title: 'Done',
    description: 'Verified and shipped tasks',
    shortcutKey: '4',
  },
];

export const COLUMN_ORDER: ColumnId[] = ['backlog', 'today', 'in_progress', 'done'];

export const PRIORITY_META: Record<Priority, PriorityMeta> = {
  urgent: {
    id: 'urgent',
    label: 'Urgent',
    symbol: '▲',
    textColor: 'text-red-700',
    dotColor: 'bg-red-600',
    borderColor: 'border-red-600',
    shortcut: '1',
  },
  high: {
    id: 'high',
    label: 'High',
    symbol: '↑',
    textColor: 'text-amber-700',
    dotColor: 'bg-amber-600',
    borderColor: 'border-amber-600',
    shortcut: '2',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    symbol: '→',
    textColor: 'text-blue-700',
    dotColor: 'bg-blue-600',
    borderColor: 'border-blue-600',
    shortcut: '3',
  },
  low: {
    id: 'low',
    label: 'Low',
    symbol: '↓',
    textColor: 'text-slate-600',
    dotColor: 'bg-slate-400',
    borderColor: 'border-slate-400',
    shortcut: '4',
  },
};

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export const CATEGORIES = [
  'Architecture',
  'Frontend',
  'Backend',
  'Security',
  'Design System',
  'Performance',
];

export function getReferenceTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysIso(baseIso: string, offsetDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export type DueStatus = 'overdue' | 'today' | 'upcoming' | 'completed';

export function getDueStatus(task: Pick<Task, 'dueDate' | 'columnId'>, todayIso: string): DueStatus {
  if (task.columnId === 'done') {
    return 'completed';
  }
  if (!task.dueDate) {
    return 'upcoming';
  }
  if (task.dueDate < todayIso) {
    return 'overdue';
  }
  if (task.dueDate === todayIso) {
    return 'today';
  }
  return 'upcoming';
}

export function formatDueDateLabel(dueDate: string, todayIso: string): string {
  if (!dueDate) return 'No date';
  if (dueDate === todayIso) return 'Today';

  const [y, m, d] = dueDate.split('-').map(Number);
  if (!y || !m || !d) return dueDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${String(d).padStart(2, '0')}`;
}

export interface ParsedQuickInput {
  cleanTitle: string;
  priority?: Priority;
  columnId?: ColumnId;
  category?: string;
}

/**
 * Parses inline tokens in quick task creation input:
 * - !urgent, !high, !medium, !low
 * - @backlog, @today, @progress / @in_progress, @done
 * - #CategoryName
 */
export function parseQuickTaskInput(rawTitle: string): ParsedQuickInput {
  let text = rawTitle.trim();
  let priority: Priority | undefined;
  let columnId: ColumnId | undefined;
  let category: string | undefined;

  const priorityMatch = text.match(/(?:^|\s)!(urgent|high|medium|low)\b/i);
  if (priorityMatch) {
    priority = priorityMatch[1].toLowerCase() as Priority;
    text = text.replace(priorityMatch[0], ' ');
  }

  const colMatch = text.match(/(?:^|\s)@(backlog|today|in_progress|progress|done)\b/i);
  if (colMatch) {
    const rawCol = colMatch[1].toLowerCase();
    columnId = rawCol === 'progress' ? 'in_progress' : (rawCol as ColumnId);
    text = text.replace(colMatch[0], ' ');
  }

  const catMatch = text.match(/(?:^|\s)#([A-Za-z0-9_-]+)/);
  if (catMatch) {
    category = catMatch[1].replace(/[-_]/g, ' ');
    text = text.replace(catMatch[0], ' ');
  }

  const cleanTitle = text.replace(/\s+/g, ' ').trim();
  return {
    cleanTitle,
    priority,
    columnId,
    category,
  };
}

export function generateNextTaskCode(tasks: Task[]): string {
  let maxNum = 100;
  for (const t of tasks) {
    const match = t.code.match(/VEL-(\d+)/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `VEL-${maxNum + 1}`;
}

export function createTask(
  tasks: Task[],
  params: {
    title: string;
    description?: string;
    columnId: ColumnId;
    priority: Priority;
    dueDate: string;
    category: string;
  }
): Task {
  const parsed = parseQuickTaskInput(params.title);
  const finalTitle = parsed.cleanTitle;
  if (!finalTitle) {
    throw new Error('Task title cannot be empty');
  }

  const targetColumn = parsed.columnId ?? params.columnId;
  const targetPriority = parsed.priority ?? params.priority;
  const targetCategory = parsed.category ?? params.category;

  const columnTasks = tasks.filter((t) => t.columnId === targetColumn);
  const minOrder = columnTasks.length > 0 ? Math.min(...columnTasks.map((t) => t.order)) : 1;

  return {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    code: generateNextTaskCode(tasks),
    title: finalTitle,
    description: params.description?.trim() ?? '',
    columnId: targetColumn,
    priority: targetPriority,
    dueDate: params.dueDate,
    category: targetCategory || 'Frontend',
    subtasks: [],
    createdAt: new Date().toISOString(),
    order: minOrder - 1,
  };
}

export function moveTaskToColumn(
  tasks: Task[],
  taskId: string,
  targetColumnId: ColumnId,
  targetIndex?: number
): Task[] {
  const movingTask = tasks.find((t) => t.id === taskId);
  if (!movingTask) return tasks;

  const remainingInTarget = tasks
    .filter((t) => t.columnId === targetColumnId && t.id !== taskId)
    .sort((a, b) => a.order - b.order);

  const insertAt =
    targetIndex === undefined
      ? 0
      : Math.max(0, Math.min(targetIndex, remainingInTarget.length));

  const updatedTargetList = [
    ...remainingInTarget.slice(0, insertAt),
    { ...movingTask, columnId: targetColumnId },
    ...remainingInTarget.slice(insertAt),
  ].map((t, index) => ({
    ...t,
    order: index,
  }));

  const targetMap = new Map(updatedTargetList.map((t) => [t.id, t]));
  return tasks.map((t) => targetMap.get(t.id) ?? t);
}

export function moveTaskAdjacentColumn(
  tasks: Task[],
  taskId: string,
  direction: 'left' | 'right'
): Task[] {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return tasks;

  const currentIdx = COLUMN_ORDER.indexOf(task.columnId);
  const nextIdx = direction === 'left' ? currentIdx - 1 : currentIdx + 1;
  if (nextIdx < 0 || nextIdx >= COLUMN_ORDER.length) {
    return tasks;
  }
  return moveTaskToColumn(tasks, taskId, COLUMN_ORDER[nextIdx], 0);
}

export function cycleTaskPriority(priority: Priority): Priority {
  const order: Priority[] = ['low', 'medium', 'high', 'urgent'];
  const idx = order.indexOf(priority);
  return order[(idx + 1) % order.length];
}

export function filterTasks(
  tasks: Task[],
  filters: FilterState,
  todayIso: string
): Task[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return tasks.filter((task) => {
    // View Preset check
    if (filters.viewPreset === 'today_focus') {
      const isDueTodayOrOverdue = task.dueDate <= todayIso && task.columnId !== 'done';
      const isInTodayOrProgress = task.columnId === 'today' || task.columnId === 'in_progress';
      if (!isDueTodayOrOverdue && !isInTodayOrProgress) return false;
    } else if (filters.viewPreset === 'overdue') {
      if (getDueStatus(task, todayIso) !== 'overdue') return false;
    }

    // Priority filter check
    if (filters.priority !== 'all' && task.priority !== filters.priority) {
      return false;
    }

    // Due date filter check
    if (filters.dueFilter !== 'all') {
      const status = getDueStatus(task, todayIso);
      if (filters.dueFilter === 'overdue' && status !== 'overdue') return false;
      if (filters.dueFilter === 'today' && task.dueDate !== todayIso) return false;
      if (filters.dueFilter === 'upcoming' && task.dueDate <= todayIso) return false;
    }

    // Instant Search query check
    if (query) {
      const haystack = [
        task.code,
        task.title,
        task.description,
        task.category,
        task.priority,
        ...task.subtasks.map((s) => s.title),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

export function getInitialTasks(todayIso: string): Task[] {
  return [
    {
      id: 'task-101',
      code: 'VEL-101',
      title: 'Implement keyboard command dispatcher and roving focus index',
      description: 'Support J/K vertical navigation, H/L column switching, and bracket shortcuts for instant status transitions without leaving the keyboard.',
      columnId: 'in_progress',
      priority: 'urgent',
      dueDate: todayIso,
      category: 'Frontend',
      subtasks: [
        { id: 'sub-1', title: 'Bind global keydown listener with input guard', completed: true },
        { id: 'sub-2', title: 'Add bracket key [ and ] column movement', completed: true },
        { id: 'sub-3', title: 'Verify focus ring contrast across all four lanes', completed: false },
      ],
      createdAt: '2026-11-23T09:00:00.000Z',
      order: 0,
    },
    {
      id: 'task-102',
      code: 'VEL-102',
      title: 'Audit database connection pooling under burst write traffic',
      description: 'PgBouncer transaction pooling drops idle connections after 45s spikes; benchmark queue saturation thresholds.',
      columnId: 'today',
      priority: 'urgent',
      dueDate: addDaysIso(todayIso, -1),
      category: 'Backend',
      subtasks: [
        { id: 'sub-4', title: 'Reproduce saturation with 500 concurrent workers', completed: true },
        { id: 'sub-5', title: 'Tune max_client_conn and reserve_pool_size', completed: false },
      ],
      createdAt: '2026-11-22T14:30:00.000Z',
      order: 0,
    },
    {
      id: 'task-103',
      code: 'VEL-103',
      title: 'Design tabular numeral metrics header and filter toolbar',
      description: 'Ensure zero layout shift when task counts and completion percentages increment during drag-and-drop transitions.',
      columnId: 'today',
      priority: 'high',
      dueDate: todayIso,
      category: 'Design System',
      subtasks: [
        { id: 'sub-6', title: 'Apply JetBrains Mono tabular-nums to column counters', completed: true },
        { id: 'sub-7', title: 'Wire segmented priority and due date filters', completed: false },
      ],
      createdAt: '2026-11-24T11:15:00.000Z',
      order: 1,
    },
    {
      id: 'task-104',
      code: 'VEL-104',
      title: 'Rotate OAuth2 signing keys and enforce PKCE challenge verification',
      description: 'Deprecate legacy implicit grant tokens across internal microservices before Q4 security freeze.',
      columnId: 'in_progress',
      priority: 'high',
      dueDate: addDaysIso(todayIso, 1),
      category: 'Security',
      subtasks: [
        { id: 'sub-8', title: 'Publish new JWKS keyset endpoint', completed: true },
        { id: 'sub-9', title: 'Verify S256 code challenge on token exchange', completed: false },
      ],
      createdAt: '2026-11-24T16:00:00.000Z',
      order: 1,
    },
    {
      id: 'task-105',
      code: 'VEL-105',
      title: 'Eliminate redundant bundle chunks in Vite production build',
      description: 'Split heavy chart parsers and inspect vendor chunk boundaries to keep initial JS payload under 65KB gzipped.',
      columnId: 'backlog',
      priority: 'medium',
      dueDate: addDaysIso(todayIso, 3),
      category: 'Performance',
      subtasks: [
        { id: 'sub-10', title: 'Run rollup-plugin-visualizer on production bundle', completed: false },
      ],
      createdAt: '2026-11-21T10:00:00.000Z',
      order: 0,
    },
    {
      id: 'task-106',
      code: 'VEL-106',
      title: 'Specify event schema for multi-region webhook retry queue',
      description: 'Define exponential backoff jitter parameters and dead-letter retention policy for failed customer webhook deliveries.',
      columnId: 'backlog',
      priority: 'high',
      dueDate: addDaysIso(todayIso, -2),
      category: 'Architecture',
      subtasks: [
        { id: 'sub-11', title: 'Draft idempotency key header contract', completed: true },
        { id: 'sub-12', title: 'Review DLQ replay semantics with platform team', completed: false },
      ],
      createdAt: '2026-11-20T08:45:00.000Z',
      order: 1,
    },
    {
      id: 'task-107',
      code: 'VEL-107',
      title: 'Migrate legacy CSS utility overrides to Tailwind v4 custom variants',
      description: 'Clean up stylesheet cascade and enforce WCAG AA 4.5:1 text contrast across all interactive card states.',
      columnId: 'done',
      priority: 'medium',
      dueDate: addDaysIso(todayIso, -1),
      category: 'Design System',
      subtasks: [
        { id: 'sub-13', title: 'Remove legacy postcss config', completed: true },
        { id: 'sub-14', title: 'Verify focus-visible rings on keyboard tab order', completed: true },
      ],
      createdAt: '2026-11-19T12:00:00.000Z',
      order: 0,
    },
    {
      id: 'task-108',
      code: 'VEL-108',
      title: 'Add deterministic local storage persistence with schema migration guard',
      description: 'Hydrate board state synchronously on boot and persist drag-and-drop column mutations immediately.',
      columnId: 'done',
      priority: 'low',
      dueDate: todayIso,
      category: 'Frontend',
      subtasks: [
        { id: 'sub-15', title: 'Write JSON serialization wrapper with fallback seed', completed: true },
      ],
      createdAt: '2026-11-18T15:20:00.000Z',
      order: 1,
    },
  ];
}
