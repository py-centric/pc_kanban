import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import {
  ColumnId,
  FilterState,
  Priority,
  Task,
  ViewPreset,
} from './types/kanban';
import {
  COLUMN_ORDER,
  COLUMNS,
  createTask,
  cycleTaskPriority,
  filterTasks,
  getDueStatus,
  getInitialTasks,
  getReferenceTodayIso,
  moveTaskAdjacentColumn,
  moveTaskToColumn,
  PRIORITY_META,
} from './utils/kanbanLogic';
import { TopBar } from './components/TopBar';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { TaskCard } from './components/TaskCard';
import { TaskDetailModal } from './components/TaskDetailModal';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';

const STORAGE_KEY = 'veloce_kanban_tasks_v1';

export default function App() {
  const todayIso = useMemo(() => getReferenceTodayIso(), []);

  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to deterministic seed data
    }
    return getInitialTasks(todayIso);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota errors
    }
  }, [tasks]);

  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    priority: 'all',
    dueFilter: 'all',
    viewPreset: 'all',
  });

  const [quickTargetColumn, setQuickTargetColumn] = useState<ColumnId>('today');
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ColumnId | null>(null);
  const [lastDeletedTask, setLastDeletedTask] = useState<Task | null>(null);

  const quickAddInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const visibleTasks = useMemo(
    () => filterTasks(tasks, filters, todayIso),
    [tasks, filters, todayIso]
  );

  const tasksByColumn = useMemo(() => {
    const grouped: Record<ColumnId, Task[]> = {
      backlog: [],
      today: [],
      in_progress: [],
      done: [],
    };
    for (const task of visibleTasks) {
      grouped[task.columnId].push(task);
    }
    for (const colId of COLUMN_ORDER) {
      grouped[colId].sort((a, b) => a.order - b.order);
    }
    return grouped;
  }, [visibleTasks]);

  const overdueCount = useMemo(
    () => tasks.filter((t) => getDueStatus(t, todayIso) === 'overdue').length,
    [tasks, todayIso]
  );

  const todayFocusCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (t.dueDate <= todayIso && t.columnId !== 'done') ||
          t.columnId === 'today' ||
          t.columnId === 'in_progress'
      ).length,
    [tasks, todayIso]
  );

  const doneCount = useMemo(
    () => tasks.filter((t) => t.columnId === 'done').length,
    [tasks]
  );

  const focusDomCard = useCallback((taskId: string) => {
    setFocusedTaskId(taskId);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-task-id="${taskId}"]`);
      el?.focus();
    });
  }, []);

  const handleUpdateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      searchQuery: '',
      priority: 'all',
      dueFilter: 'all',
      viewPreset: 'all',
    });
  }, []);

  const handleSelectPreset = useCallback((preset: ViewPreset) => {
    setFilters((prev) => ({
      ...prev,
      viewPreset: preset,
      dueFilter: preset === 'overdue' ? 'overdue' : 'all',
    }));
  }, []);

  const handleCreateTask = useCallback(
    (params: {
      title: string;
      columnId: ColumnId;
      priority: Priority;
      dueDate: string;
      category: string;
    }) => {
      const newTask = createTask(tasks, params);
      setTasks((prev) => [newTask, ...prev]);
      setFocusedTaskId(newTask.id);
    },
    [tasks]
  );

  const handleMoveAdjacent = useCallback(
    (taskId: string, direction: 'left' | 'right') => {
      setTasks((prev) => moveTaskAdjacentColumn(prev, taskId, direction));
      focusDomCard(taskId);
    },
    [focusDomCard]
  );

  const handleCyclePriority = useCallback((taskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, priority: cycleTaskPriority(t.priority) } : t
      )
    );
  }, []);

  const handleSetPriority = useCallback((taskId: string, priority: Priority) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, priority } : t))
    );
  }, []);

  const handleToggleDone = useCallback((taskId: string) => {
    setTasks((prev) => {
      const target = prev.find((t) => t.id === taskId);
      if (!target) return prev;
      const nextCol: ColumnId = target.columnId === 'done' ? 'today' : 'done';
      return moveTaskToColumn(prev, taskId, nextCol, 0);
    });
  }, []);

  const handleSaveTask = useCallback((updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }, []);

  const handleDeleteTask = useCallback((taskId: string) => {
    setTasks((prev) => {
      const target = prev.find((t) => t.id === taskId);
      if (target) {
        setLastDeletedTask(target);
      }
      return prev.filter((t) => t.id !== taskId);
    });
    setFocusedTaskId((prev) => (prev === taskId ? null : prev));
  }, []);

  const handleUndoDelete = useCallback(() => {
    if (!lastDeletedTask) return;
    setTasks((prev) => [lastDeletedTask, ...prev]);
    setFocusedTaskId(lastDeletedTask.id);
    setLastDeletedTask(null);
  }, [lastDeletedTask]);

  // Global keyboard navigation & command shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isInputFocused) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }

      if (editingTask || isShortcutsOpen) {
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        quickAddInputRef.current?.focus();
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape' && filters.searchQuery) {
        e.preventDefault();
        handleUpdateFilters({ searchQuery: '' });
        return;
      }

      // Priority shortcuts 1-4 on focused card
      if (focusedTaskId && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const map: Record<string, Priority> = {
          '1': 'urgent',
          '2': 'high',
          '3': 'medium',
          '4': 'low',
        };
        handleSetPriority(focusedTaskId, map[e.key]);
        return;
      }

      if (focusedTaskId && (e.key === 'Backspace' || e.key === 'Delete')) {
        e.preventDefault();
        handleDeleteTask(focusedTaskId);
        return;
      }

      // Spatial navigation across columns & cards: J/K or Down/Up, H/L or Left/Right
      const isVertical =
        e.key === 'j' ||
        e.key === 'J' ||
        e.key === 'ArrowDown' ||
        e.key === 'k' ||
        e.key === 'K' ||
        e.key === 'ArrowUp';
      const isHorizontal =
        e.key === 'h' ||
        e.key === 'H' ||
        e.key === 'ArrowLeft' ||
        e.key === 'l' ||
        e.key === 'L' ||
        e.key === 'ArrowRight';

      if (!isVertical && !isHorizontal) return;

      e.preventDefault();

      if (visibleTasks.length === 0) return;

      const currentTask = visibleTasks.find((t) => t.id === focusedTaskId);
      if (!currentTask) {
        // Focus first available task from first non-empty column
        for (const colId of COLUMN_ORDER) {
          if (tasksByColumn[colId].length > 0) {
            focusDomCard(tasksByColumn[colId][0].id);
            return;
          }
        }
        return;
      }

      const currentColList = tasksByColumn[currentTask.columnId];
      const currentIdxInCol = currentColList.findIndex(
        (t) => t.id === currentTask.id
      );

      if (isVertical) {
        const delta =
          e.key === 'j' || e.key === 'J' || e.key === 'ArrowDown' ? 1 : -1;
        const nextIdx =
          (currentIdxInCol + delta + currentColList.length) %
          currentColList.length;
        focusDomCard(currentColList[nextIdx].id);
      } else if (isHorizontal) {
        const delta =
          e.key === 'l' || e.key === 'L' || e.key === 'ArrowRight' ? 1 : -1;
        const currentColOrderIdx = COLUMN_ORDER.indexOf(currentTask.columnId);

        for (let step = 1; step <= COLUMN_ORDER.length; step++) {
          const candidateColIdx =
            (currentColOrderIdx + delta * step + COLUMN_ORDER.length) %
            COLUMN_ORDER.length;
          const candidateList = tasksByColumn[COLUMN_ORDER[candidateColIdx]];
          if (candidateList.length > 0) {
            const clampedRow = Math.min(currentIdxInCol, candidateList.length - 1);
            focusDomCard(candidateList[clampedRow].id);
            return;
          }
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    editingTask,
    isShortcutsOpen,
    filters.searchQuery,
    focusedTaskId,
    visibleTasks,
    tasksByColumn,
    focusDomCard,
    handleUpdateFilters,
    handleSetPriority,
    handleDeleteTask,
  ]);

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, task: Task) => {
    setDraggedTaskId(task.id);
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  const handleColumnDragOver = (
    e: React.DragEvent<HTMLElement>,
    columnId: ColumnId
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleColumnDrop = (
    e: React.DragEvent<HTMLElement>,
    targetColumnId: ColumnId
  ) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDragOverColumn(null);
    setDraggedTaskId(null);
    if (!taskId) return;
    setTasks((prev) => moveTaskToColumn(prev, taskId, targetColumnId, 0));
    focusDomCard(taskId);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract (3-Zone Header) */}
      <TopBar
        activePreset={filters.viewPreset}
        onSelectPreset={handleSelectPreset}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onFocusQuickAdd={() => quickAddInputRef.current?.focus()}
        overdueCount={overdueCount}
        todayFocusCount={todayFocusCount}
        totalCount={tasks.length}
      />

      {/* Workspace Quick Add & Instant Search/Filter Toolbar */}
      <WorkspaceToolbar
        quickAddInputRef={quickAddInputRef}
        searchInputRef={searchInputRef}
        filters={filters}
        onUpdateFilters={handleUpdateFilters}
        onResetFilters={handleResetFilters}
        onCreateTask={handleCreateTask}
        todayIso={todayIso}
        quickTargetColumn={quickTargetColumn}
        onChangeQuickTargetColumn={setQuickTargetColumn}
        visibleCount={visibleTasks.length}
        totalCount={tasks.length}
        doneCount={doneCount}
      />

      {/* Undo Delete Notification Banner */}
      {lastDeletedTask && (
        <div
          role="status"
          className="bg-slate-900 text-white px-6 py-2.5 flex items-center justify-between text-xs"
        >
          <span>
            Removed <strong className="font-mono">{lastDeletedTask.code}</strong> ({lastDeletedTask.title})
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleUndoDelete}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Undo delete
            </button>
            <button
              type="button"
              onClick={() => setLastDeletedTask(null)}
              className="text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main 4-Column Kanban Workspace */}
      <main id="board" className="flex-1 px-6 py-5 overflow-x-auto">
        {visibleTasks.length === 0 ? (
          <div className="max-w-md mx-auto my-12 bg-white border border-slate-200 rounded-xl p-8 text-center">
            <h2 className="font-display text-base font-bold text-slate-900 mb-1">
              No matching tasks on the board
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              No tasks match your current search or priority/due date filter combination.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Clear Active Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start min-w-[320px]">
            {COLUMNS.map((col) => {
              const colTasks = tasksByColumn[col.id];
              const isDropTarget = dragOverColumn === col.id;
              const urgentInCol = colTasks.filter((t) => t.priority === 'urgent').length;

              return (
                <section
                  key={col.id}
                  aria-label={`${col.title} column (${colTasks.length} tasks)`}
                  onDragOver={(e) => handleColumnDragOver(e, col.id)}
                  onDragLeave={() => {
                    if (dragOverColumn === col.id) setDragOverColumn(null);
                  }}
                  onDrop={(e) => handleColumnDrop(e, col.id)}
                  className={`flex flex-col rounded-xl border transition-colors p-4 min-h-[540px] ${
                    isDropTarget
                      ? 'bg-slate-100/90 border-slate-900 ring-2 ring-slate-900/10'
                      : 'bg-slate-100/60 border-slate-200/90'
                  }`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200/80">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-sm font-bold text-slate-900">
                          {col.title}
                        </h2>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {colTasks.length}
                        </span>
                        {urgentInCol > 0 && col.id !== 'done' && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-xs font-mono tabular-nums text-red-700 font-medium">
                              {urgentInCol} urgent
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {col.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setQuickTargetColumn(col.id);
                        quickAddInputRef.current?.focus();
                      }}
                      aria-label={`Quick add task to ${col.title}`}
                      title={`Add task to ${col.title}`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-white rounded-md transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Column Task Cards Stack */}
                  <div className="flex-1 space-y-2.5">
                    {colTasks.length === 0 ? (
                      <div className="h-44 border border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center p-4 text-center">
                        <p className="text-xs text-slate-500 mb-2">
                          No tasks in {col.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setQuickTargetColumn(col.id);
                            quickAddInputRef.current?.focus();
                          }}
                          className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-2"
                        >
                          + Add task to {col.title}
                        </button>
                      </div>
                    ) : (
                      colTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          todayIso={todayIso}
                          isFocused={focusedTaskId === task.id}
                          onFocusCard={setFocusedTaskId}
                          onOpenDetail={setEditingTask}
                          onCyclePriority={handleCyclePriority}
                          onMoveAdjacent={handleMoveAdjacent}
                          onToggleDone={handleToggleDone}
                          onDragStart={handleDragStart}
                          onDragEnd={handleDragEnd}
                        />
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Quiet Footer with Priority Legend & Reset Board Option */}
      <footer className="px-6 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-slate-700">Priority Labels:</span>
          {(['urgent', 'high', 'medium', 'low'] as Priority[]).map((p, idx) => {
            const meta = PRIORITY_META[p];
            return (
              <React.Fragment key={p}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className={`inline-flex items-center gap-1.5 font-medium ${meta.textColor}`}>
                  <span className={`w-2 h-2 rounded-xs ${meta.dotColor}`} aria-hidden="true" />
                  <span>
                    {meta.symbol} {meta.label} (Key {meta.shortcut})
                  </span>
                </span>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const seed = getInitialTasks(todayIso);
              setTasks(seed);
              handleResetFilters();
              setLastDeletedTask(null);
            }}
            className="text-slate-500 hover:text-slate-900 underline underline-offset-2"
          >
            Reset demo tasks
          </button>
        </div>
      </footer>

      {/* Task Detail Edit Modal */}
      <TaskDetailModal
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSaveTask={handleSaveTask}
        onDeleteTask={handleDeleteTask}
      />

      {/* Keyboard Shortcuts Reference Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </div>
  );
}
