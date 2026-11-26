import React from 'react';
import type { AiExecutionLabel, BoardFilter, Priority, SwimlaneKey } from '../core/types';

export interface BoardToolbarProps {
  title: string;
  filter: BoardFilter;
  swimlaneKey: SwimlaneKey;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onFilterChange: (next: BoardFilter) => void;
  onSwimlaneChange: (next: SwimlaneKey) => void;
  onQuickAdd: () => void;
  onOpenHelp: () => void;
}

export function BoardToolbar({
  title,
  filter,
  swimlaneKey,
  searchInputRef,
  onFilterChange,
  onSwimlaneChange,
  onQuickAdd,
  onOpenHelp,
}: BoardToolbarProps) {
  return (
    <header className="pc-kanban-toolbar" aria-label={`${title} toolbar`}>
      <strong>{title}</strong>
      <input
        ref={searchInputRef}
        type="search"
        aria-label="Search cards"
        placeholder="Search cards (/)"
        className="pc-kanban-input"
        value={filter.query}
        onChange={(e) => onFilterChange({ ...filter, query: e.target.value })}
      />
      <select
        aria-label="Filter by priority"
        className="pc-kanban-select"
        value={filter.priority}
        onChange={(e) =>
          onFilterChange({ ...filter, priority: e.target.value as Priority | 'all' })
        }
      >
        <option value="all">All priorities</option>
        <option value="P0">P0</option>
        <option value="P1">P1</option>
        <option value="P2">P2</option>
      </select>
      <select
        aria-label="Filter by AI label"
        className="pc-kanban-select"
        value={filter.aiLabel}
        onChange={(e) =>
          onFilterChange({ ...filter, aiLabel: e.target.value as AiExecutionLabel | 'all' })
        }
      >
        <option value="all">All AI labels</option>
        <option value="ai:autonomous">ai:autonomous</option>
        <option value="ai:hitl">ai:hitl</option>
        <option value="ai:human-only">ai:human-only</option>
      </select>
      <select
        aria-label="Group by swimlane"
        className="pc-kanban-select"
        value={swimlaneKey}
        onChange={(e) => onSwimlaneChange(e.target.value as SwimlaneKey)}
      >
        <option value="none">Swimlane: None</option>
        <option value="project">Swimlane: Project</option>
        <option value="assignee">Swimlane: Assignee</option>
      </select>
      <button type="button" className="pc-kanban-btn pc-kanban-btn--primary" onClick={onQuickAdd}>
        + Add Card (n)
      </button>
      <button type="button" className="pc-kanban-btn" onClick={onOpenHelp} aria-label="Shortcuts help">
        ?
      </button>
    </header>
  );
}
