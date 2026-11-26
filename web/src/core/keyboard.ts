import type { BoardState, KanbanCard, KeyboardNavAction, KeyboardNavState } from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function focusAt(
  state: BoardState,
  columnIndex: number,
  cardIndex: number,
  visibleByColumn: Record<string, KanbanCard[]>,
): KeyboardNavAction {
  const cols = state.config.columns;
  if (cols.length === 0) return { type: 'noop' };
  const nextColIdx = clamp(columnIndex, 0, cols.length - 1);
  const col = cols[nextColIdx];
  const colCards = visibleByColumn[col.id] ?? [];
  const nextCardIdx = colCards.length === 0 ? 0 : clamp(cardIndex, 0, colCards.length - 1);
  const activeCard = colCards[nextCardIdx] ?? null;
  const announcement = activeCard
    ? `Focused ${activeCard.title} in ${col.title} (${nextCardIdx + 1} of ${colCards.length}).`
    : `Focused empty column ${col.title}.`;
  return {
    type: 'focus',
    state: {
      columnIndex: nextColIdx,
      cardIndex: nextCardIdx,
      activeCardId: activeCard ? activeCard.id : null,
    },
    announcement,
  };
}

function resolveMoveDirection(
  state: BoardState,
  nav: KeyboardNavState,
  delta: -1 | 1,
): KeyboardNavAction {
  if (!nav.activeCardId) return { type: 'noop' };
  const targetIdx = nav.columnIndex + delta;
  if (targetIdx < 0 || targetIdx >= state.config.columns.length) return { type: 'noop' };
  const targetCol = state.config.columns[targetIdx];
  return {
    type: 'move_card',
    cardId: nav.activeCardId,
    toColumnId: targetCol.id,
    announcement: `Requested move to ${targetCol.title}.`,
  };
}

export function resolveKeyboardCommand(
  state: BoardState,
  nav: KeyboardNavState,
  key: string,
  shiftKey: boolean,
  visibleByColumn: Record<string, KanbanCard[]>,
): KeyboardNavAction {
  const cols = state.config.columns;
  if (cols.length === 0) return { type: 'noop' };

  if (shiftKey && key === 'ArrowRight') return resolveMoveDirection(state, nav, 1);
  if (shiftKey && key === 'ArrowLeft') return resolveMoveDirection(state, nav, -1);
  if (key === ']') return resolveMoveDirection(state, nav, 1);
  if (key === '[') return resolveMoveDirection(state, nav, -1);

  if (key === 'j' || key === 'ArrowDown') {
    return focusAt(state, nav.columnIndex, nav.cardIndex + 1, visibleByColumn);
  }
  if (key === 'k' || key === 'ArrowUp') {
    return focusAt(state, nav.columnIndex, nav.cardIndex - 1, visibleByColumn);
  }
  if (key === 'l' || key === 'ArrowRight') {
    return focusAt(state, nav.columnIndex + 1, nav.cardIndex, visibleByColumn);
  }
  if (key === 'h' || key === 'ArrowLeft') {
    return focusAt(state, nav.columnIndex - 1, nav.cardIndex, visibleByColumn);
  }
  if (key === 'n') {
    const col = cols[clamp(nav.columnIndex, 0, cols.length - 1)];
    return { type: 'quick_add', columnId: col.id };
  }
  if (key === '/') return { type: 'focus_search' };
  if (key === 'Enter' && nav.activeCardId) return { type: 'open_card', cardId: nav.activeCardId };
  if (key === '?') return { type: 'toggle_help' };

  return { type: 'noop' };
}
