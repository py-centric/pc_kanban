export type ColumnId = 'backlog' | 'today' | 'in_progress' | 'done';

export type Priority = 'urgent' | 'high' | 'medium' | 'low';

export type DueFilter = 'all' | 'overdue' | 'today' | 'upcoming';

export type ViewPreset = 'all' | 'today_focus' | 'overdue';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  code: string;
  title: string;
  description: string;
  columnId: ColumnId;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  category: string;
  subtasks: Subtask[];
  createdAt: string;
  order: number;
}

export interface ColumnDefinition {
  id: ColumnId;
  title: string;
  description: string;
  shortcutKey: string;
}

export interface PriorityMeta {
  id: Priority;
  label: string;
  symbol: string;
  textColor: string;
  dotColor: string;
  borderColor: string;
  shortcut: string;
}

export interface FilterState {
  searchQuery: string;
  priority: Priority | 'all';
  dueFilter: DueFilter;
  viewPreset: ViewPreset;
}
