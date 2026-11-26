import React from 'react';
import { ViewPreset } from '../types/kanban';

interface TopBarProps {
  activePreset: ViewPreset;
  onSelectPreset: (preset: ViewPreset) => void;
  onOpenShortcuts: () => void;
  onFocusQuickAdd: () => void;
  overdueCount: number;
  todayFocusCount: number;
  totalCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activePreset,
  onSelectPreset,
  onOpenShortcuts,
  onFocusQuickAdd,
  overdueCount,
  todayFocusCount,
  totalCount,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-white border-b border-slate-200">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#board"
        onClick={(e) => {
          e.preventDefault();
          onSelectPreset('all');
        }}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-sm"
      >
        Veloce
      </a>

      {/* Zone 2: 4 clean single-line text navigation links */}
      <nav aria-label="Workspace views" className="flex items-center gap-6 text-sm font-medium text-slate-600 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelectPreset('all')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            activePreset === 'all'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Board ({totalCount})
        </button>
        <button
          type="button"
          onClick={() => onSelectPreset('today_focus')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            activePreset === 'today_focus'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Today Focus ({todayFocusCount})
        </button>
        <button
          type="button"
          onClick={() => onSelectPreset('overdue')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            activePreset === 'overdue'
              ? 'border-red-600 text-red-700 font-semibold'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Overdue ({overdueCount})
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        >
          Shortcuts (?)
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onFocusQuickAdd}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900"
        >
          New Task (N)
        </button>
      </div>
    </header>
  );
};
