import React, { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import {
  ColumnId,
  DueFilter,
  FilterState,
  Priority,
} from '../types/kanban';
import {
  CATEGORIES,
  COLUMNS,
  PRIORITY_META,
} from '../utils/kanbanLogic';

interface WorkspaceToolbarProps {
  quickAddInputRef: React.RefObject<HTMLInputElement | null>;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  filters: FilterState;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onCreateTask: (params: {
    title: string;
    columnId: ColumnId;
    priority: Priority;
    dueDate: string;
    category: string;
  }) => void;
  todayIso: string;
  quickTargetColumn: ColumnId;
  onChangeQuickTargetColumn: (col: ColumnId) => void;
  visibleCount: number;
  totalCount: number;
  doneCount: number;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  quickAddInputRef,
  searchInputRef,
  filters,
  onUpdateFilters,
  onResetFilters,
  onCreateTask,
  todayIso,
  quickTargetColumn,
  onChangeQuickTargetColumn,
  visibleCount,
  totalCount,
  doneCount,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('medium');
  const [quickDueDate, setQuickDueDate] = useState<string>(todayIso);
  const [quickCategory, setQuickCategory] = useState<string>('Frontend');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) {
      setValidationError('Enter a task title before adding to the board.');
      quickAddInputRef.current?.focus();
      return;
    }
    setValidationError(null);
    onCreateTask({
      title: quickTitle,
      columnId: quickTargetColumn,
      priority: quickPriority,
      dueDate: quickDueDate,
      category: quickCategory,
    });
    setQuickTitle('');
  };

  const hasActiveFilters =
    filters.searchQuery.trim() !== '' ||
    filters.priority !== 'all' ||
    filters.dueFilter !== 'all' ||
    filters.viewPreset !== 'all';

  const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <section
      aria-label="Quick task creation and board filters"
      className="bg-white border-b border-slate-200 px-6 py-4 space-y-3"
    >
      {/* Row 1: Quick Task Creation Form */}
      <form onSubmit={handleQuickSubmit} className="flex flex-wrap items-center gap-2.5" noValidate>
        <div className="relative flex-1 min-w-[260px]">
          <label htmlFor="quick-task-title" className="sr-only">
            Quick add task title
          </label>
          <input
            ref={quickAddInputRef}
            id="quick-task-title"
            type="text"
            value={quickTitle}
            onChange={(e) => {
              setQuickTitle(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Quick create task (Press N to focus, supports !urgent @today #Backend)..."
            className={`w-full pl-3.5 pr-3 py-2 text-sm bg-slate-50 border rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
              validationError
                ? 'border-red-500 focus:ring-red-600'
                : 'border-slate-200 focus:ring-slate-900'
            }`}
          />
        </div>

        {/* Column selector */}
        <div className="flex items-center">
          <label htmlFor="quick-task-column" className="sr-only">
            Target column
          </label>
          <select
            id="quick-task-column"
            aria-label="Target column"
            value={quickTargetColumn}
            onChange={(e) => onChangeQuickTargetColumn(e.target.value as ColumnId)}
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            {COLUMNS.map((col) => (
              <option key={col.id} value={col.id}>
                Column: {col.title}
              </option>
            ))}
          </select>
        </div>

        {/* Priority selector */}
        <div className="flex items-center">
          <label htmlFor="quick-task-priority" className="sr-only">
            Task priority
          </label>
          <select
            id="quick-task-priority"
            aria-label="Task priority"
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value as Priority)}
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            {(['urgent', 'high', 'medium', 'low'] as Priority[]).map((p) => (
              <option key={p} value={p}>
                Priority: {PRIORITY_META[p].symbol} {PRIORITY_META[p].label}
              </option>
            ))}
          </select>
        </div>

        {/* Category selector */}
        <div className="flex items-center">
          <label htmlFor="quick-task-category" className="sr-only">
            Task category
          </label>
          <select
            id="quick-task-category"
            aria-label="Task category"
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Due Date picker */}
        <div className="flex items-center">
          <label htmlFor="quick-task-due" className="sr-only">
            Task due date
          </label>
          <input
            id="quick-task-due"
            aria-label="Task due date"
            type="date"
            value={quickDueDate}
            onChange={(e) => setQuickDueDate(e.target.value)}
            className="px-3 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-slate-900"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add Task
        </button>
      </form>

      {validationError && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {validationError}
        </p>
      )}

      {/* Row 2: Instant Search, Priority Segmented Controls, Due Date Filters, and Tabular Board Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Instant search input */}
          <div className="relative w-52 sm:w-56">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="board-instant-search" className="sr-only">
              Search tasks by title, code, or tag
            </label>
            <input
              ref={searchInputRef}
              id="board-instant-search"
              type="search"
              value={filters.searchQuery}
              onChange={(e) => onUpdateFilters({ searchQuery: e.target.value })}
              placeholder="Filter tasks (/ to focus)..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 transition-colors"
            />
            {filters.searchQuery && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => onUpdateFilters({ searchQuery: '' })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Interactive Priority Segmented Filter Controls */}
          <div
            role="group"
            aria-label="Filter by priority"
            className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onUpdateFilters({ priority: 'all' })}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filters.priority === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            {(['urgent', 'high', 'medium', 'low'] as Priority[]).map((p) => {
              const meta = PRIORITY_META[p];
              const isActive = filters.priority === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() =>
                    onUpdateFilters({ priority: isActive ? 'all' : p })
                  }
                  className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-xs ${meta.dotColor}`} aria-hidden="true" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Due Date Segmented Filter Controls */}
          <div
            role="group"
            aria-label="Filter by due date"
            className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                { id: 'all', label: 'Any Date' },
                { id: 'overdue', label: 'Overdue' },
                { id: 'today', label: 'Due Today' },
                { id: 'upcoming', label: 'Upcoming' },
              ] as { id: DueFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onUpdateFilters({
                    dueFilter: filters.dueFilter === item.id && item.id !== 'all' ? 'all' : item.id,
                  })
                }
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filters.dueFilter === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 whitespace-nowrap shrink-0"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Unboxed Tabular Metrics Summary */}
        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
          <span>
            {visibleCount}/{totalCount} tasks
          </span>
          <span aria-hidden="true">·</span>
          <span>{completionPct}% done</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans text-slate-500">
            Keys: <kbd className="font-mono text-slate-700">J/K</kbd> nav,{' '}
            <kbd className="font-mono text-slate-700">[ / ]</kbd> move
          </span>
        </div>
      </div>
    </section>
  );
};
