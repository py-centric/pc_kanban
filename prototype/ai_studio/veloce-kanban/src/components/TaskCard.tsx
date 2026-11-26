import React from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { ColumnId, Task } from '../types/kanban';
import {
  COLUMN_ORDER,
  COLUMNS,
  formatDueDateLabel,
  getDueStatus,
  PRIORITY_META,
} from '../utils/kanbanLogic';

interface TaskCardProps {
  task: Task;
  todayIso: string;
  isFocused: boolean;
  onFocusCard: (taskId: string) => void;
  onOpenDetail: (task: Task) => void;
  onCyclePriority: (taskId: string) => void;
  onMoveAdjacent: (taskId: string, direction: 'left' | 'right') => void;
  onToggleDone: (taskId: string) => void;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, task: Task) => void;
  onDragEnd: () => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  todayIso,
  isFocused,
  onFocusCard,
  onOpenDetail,
  onCyclePriority,
  onMoveAdjacent,
  onToggleDone,
  onDragStart,
  onDragEnd,
}) => {
  const priorityMeta = PRIORITY_META[task.priority];
  const dueStatus = getDueStatus(task, todayIso);
  const dueDateLabel = formatDueDateLabel(task.dueDate, todayIso);
  const colIdx = COLUMN_ORDER.indexOf(task.columnId);
  const canMoveLeft = colIdx > 0;
  const canMoveRight = colIdx < COLUMN_ORDER.length - 1;
  const prevColName = canMoveLeft ? COLUMNS[colIdx - 1].title : '';
  const nextColName = canMoveRight ? COLUMNS[colIdx + 1].title : '';

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const totalSubtasks = task.subtasks.length;
  const isDone = task.columnId === 'done';

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      onOpenDetail(task);
    } else if (e.key === '[') {
      e.preventDefault();
      if (canMoveLeft) onMoveAdjacent(task.id, 'left');
    } else if (e.key === ']') {
      e.preventDefault();
      if (canMoveRight) onMoveAdjacent(task.id, 'right');
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      onCyclePriority(task.id);
    } else if (e.key === ' ') {
      e.preventDefault();
      onToggleDone(task.id);
    }
  };

  return (
    <div
      role="article"
      aria-label={`${task.code}: ${task.title} (${priorityMeta.label} priority)`}
      tabIndex={0}
      draggable
      data-task-id={task.id}
      onFocus={() => onFocusCard(task.id)}
      onKeyDown={handleCardKeyDown}
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
      className={`group relative bg-white rounded-lg p-3.5 border transition-all cursor-grab active:cursor-grabbing select-none focus:outline-none ${
        isFocused
          ? 'border-slate-900 ring-2 ring-slate-900/15'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Top row: Unboxed metadata kicker + Interactive Color-Coded Priority control */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
          <span className="font-mono tabular-nums font-medium text-slate-600 shrink-0">
            {task.code}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{task.category}</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCyclePriority(task.id);
          }}
          aria-label={`Priority: ${priorityMeta.label}. Click to cycle priority for ${task.code}`}
          title="Click or press P to cycle priority"
          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${priorityMeta.textColor} hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-xs`}
        >
          <span
            className={`w-2 h-2 rounded-xs ${priorityMeta.dotColor}`}
            aria-hidden="true"
          />
          <span>
            {priorityMeta.symbol} {priorityMeta.label}
          </span>
        </button>
      </div>

      {/* Primary Task Title (clickable button to open detail editor) */}
      <div className="flex items-start gap-2 mb-2">
        <button
          type="button"
          onClick={() => onToggleDone(task.id)}
          aria-label={
            isDone
              ? `Mark "${task.title}" as incomplete`
              : `Mark "${task.title}" as done`
          }
          className={`mt-0.5 w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            isDone
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'border-slate-300 hover:border-slate-500 bg-white'
          }`}
        >
          {isDone && <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail(task)}
          className={`text-left text-[15px] font-medium leading-snug focus-visible:outline-none focus-visible:underline ${
            isDone ? 'line-through text-slate-400' : 'text-slate-900 hover:text-slate-700'
          }`}
        >
          {task.title}
        </button>
      </div>

      {/* Optional concise description */}
      {task.description && (
        <p className="text-xs text-slate-500 line-clamp-2 mb-3 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Footer row: Unboxed due date & subtask counter + Keyboard/Accessible column move buttons */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
        <div className="flex items-center gap-1.5 text-slate-500 font-mono tabular-nums min-w-0 whitespace-nowrap overflow-hidden">
          <span
            className={`whitespace-nowrap shrink-0 ${
              dueStatus === 'overdue'
                ? 'text-red-700 font-semibold'
                : dueStatus === 'today'
                ? 'text-amber-700 font-semibold'
                : 'text-slate-500'
            }`}
          >
            {dueStatus === 'overdue'
              ? `Overdue · ${dueDateLabel}`
              : dueStatus === 'today'
              ? `Due Today`
              : `Due ${dueDateLabel}`}
          </span>

          {totalSubtasks > 0 && (
            <>
              <span aria-hidden="true" className="shrink-0">·</span>
              <span className="text-slate-500 whitespace-nowrap shrink-0">
                {completedSubtasks}/{totalSubtasks} steps
              </span>
            </>
          )}
        </div>

        {/* Accessible column movement controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canMoveLeft}
            onClick={(e) => {
              e.stopPropagation();
              onMoveAdjacent(task.id, 'left');
            }}
            aria-label={
              canMoveLeft
                ? `Move "${task.title}" left to ${prevColName}`
                : `Cannot move "${task.title}" further left`
            }
            title={canMoveLeft ? `Move to ${prevColName} ([)` : undefined}
            className="p-1 rounded-sm text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-25 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canMoveRight}
            onClick={(e) => {
              e.stopPropagation();
              onMoveAdjacent(task.id, 'right');
            }}
            aria-label={
              canMoveRight
                ? `Move "${task.title}" right to ${nextColName}`
                : `Cannot move "${task.title}" further right`
            }
            title={canMoveRight ? `Move to ${nextColName} (])` : undefined}
            className="p-1 rounded-sm text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-25 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
