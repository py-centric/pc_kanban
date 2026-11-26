import React, { useMemo, useRef, useState } from 'react';
import { resolveKeyboardCommand } from '../core/keyboard';
import {
  addCard,
  addCardComment,
  createCard,
  filterCards,
  groupBySwimlane,
  moveCard,
  updateCard,
} from '../core/operations';
import {
  DEFAULT_BOARD_FILTER,
  type BoardFilter,
  type BoardState,
  type KanbanCard as KanbanCardModel,
  type KeyboardNavState,
  type MoveResult,
} from '../core/types';
import { BoardToolbar } from './BoardToolbar';
import { CardDetailDialog } from './CardDetailDialog';
import { KanbanCard } from './KanbanCard';
import { ShortcutsHelpDialog } from './ShortcutsHelpDialog';

export interface KanbanBoardProps {
  state: BoardState;
  onChange: (next: BoardState) => void;
  onMoveRejected?: (result: Extract<MoveResult, { ok: false }>) => void;
  renderCardBadge?: (card: KanbanCardModel) => React.ReactNode;
}

export function KanbanBoard({
  state,
  onChange,
  onMoveRejected,
  renderCardBadge,
}: KanbanBoardProps) {
  const [filter, setFilter] = useState<BoardFilter>(DEFAULT_BOARD_FILTER);
  const [announcement, setAnnouncement] = useState('');
  const [dragCardId, setDragCardId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);
  const [quickAddColId, setQuickAddColId] = useState<string | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState('');
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const visibleCards = useMemo(() => filterCards(state.cards, filter), [state.cards, filter]);
  const swimlanes = useMemo(
    () => groupBySwimlane(state.config, visibleCards),
    [state.config, visibleCards],
  );

  const visibleByColumn = useMemo(() => {
    const map: Record<string, KanbanCardModel[]> = {};
    for (const col of state.config.columns) {
      map[col.id] = visibleCards
        .filter((c) => c.columnId === col.id)
        .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    }
    return map;
  }, [state.config.columns, visibleCards]);

  const [nav, setNav] = useState<KeyboardNavState>(() => {
    const firstCol = state.config.columns[0];
    const firstCard = firstCol ? (visibleByColumn[firstCol.id]?.[0] ?? null) : null;
    return { columnIndex: 0, cardIndex: 0, activeCardId: firstCard ? firstCard.id : null };
  });

  const applyMove = (cardId: string, toColumnId: string) => {
    const result = moveCard(state, cardId, toColumnId);
    if (result.ok) {
      onChange(result.state);
      setAnnouncement(result.announcement);
      const nextColIdx = state.config.columns.findIndex((c) => c.id === toColumnId);
      setNav((prev) => ({ ...prev, columnIndex: Math.max(0, nextColIdx), activeCardId: cardId }));
    } else {
      setAnnouncement(result.message);
      onMoveRejected?.(result);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const action = resolveKeyboardCommand(state, nav, e.key, e.shiftKey, visibleByColumn);
    if (action.type === 'noop') return;
    e.preventDefault();
    if (action.type === 'focus') {
      setNav(action.state);
      setAnnouncement(action.announcement);
    } else if (action.type === 'move_card') {
      applyMove(action.cardId, action.toColumnId);
    } else if (action.type === 'quick_add') {
      setQuickAddColId(action.columnId);
    } else if (action.type === 'focus_search') {
      searchInputRef.current?.focus();
    } else if (action.type === 'open_card') {
      setOpenCardId(action.cardId);
    } else if (action.type === 'toggle_help') {
      setHelpOpen((v) => !v);
    }
  };

  const handleQuickAddSubmit = (e: React.FormEvent, columnId: string) => {
    e.preventDefault();
    if (!quickAddTitle.trim()) return;
    const card = createCard({ id: `card-${Date.now()}`, columnId, title: quickAddTitle });
    const result = addCard(state, card);
    if (result.ok) {
      onChange(result.state);
      setAnnouncement(result.announcement);
      setQuickAddTitle('');
      setQuickAddColId(null);
    } else {
      setAnnouncement(result.message);
      onMoveRejected?.(result);
    }
  };

  const openCard = openCardId ? state.cards.find((c) => c.id === openCardId) ?? null : null;

  return (
    <div
      className="pc-kanban-root"
      role="region"
      aria-label={`${state.config.title} kanban board`}
      onKeyDown={handleKeyDown}
    >
      <BoardToolbar
        title={state.config.title}
        filter={filter}
        swimlaneKey={state.config.swimlaneKey}
        searchInputRef={searchInputRef}
        onFilterChange={setFilter}
        onSwimlaneChange={(swimlaneKey) =>
          onChange({ ...state, config: { ...state.config, swimlaneKey } })
        }
        onQuickAdd={() => setQuickAddColId(state.config.columns[nav.columnIndex]?.id ?? null)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <div role="status" aria-live="polite" data-testid="kanban-live-region" className="pc-sr-only">
        {announcement}
      </div>

      {swimlanes.map((lane) => (
        <section key={lane.id} aria-label={`Swimlane ${lane.label}`}>
          {state.config.swimlaneKey !== 'none' && (
            <div className="pc-kanban-swimlane-header">{lane.label}</div>
          )}
          <div className="pc-kanban-columns">
            {state.config.columns.map((col, colIdx) => {
              const colCards = lane.cardsByColumn[col.id] ?? [];
              const totalCount = state.cards.filter((c) => c.columnId === col.id).length;
              const isFull = col.wipLimit !== null && totalCount >= col.wipLimit;

              return (
                <div
                  key={col.id}
                  data-testid={`kanban-col-${col.id}`}
                  aria-label={`${col.title} column`}
                  className={`pc-kanban-column${dragOverColId === col.id ? ' pc-kanban-column--over' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverColId(col.id);
                  }}
                  onDragLeave={() => setDragOverColId(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverColId(null);
                    const id = e.dataTransfer.getData('text/plain') || dragCardId;
                    if (id) applyMove(id, col.id);
                    setDragCardId(null);
                  }}
                >
                  <div className="pc-kanban-column-header">
                    <h3>{col.title}</h3>
                    <span className={`pc-kanban-wip${isFull ? ' pc-kanban-wip--full' : ''}`}>
                      {col.wipLimit !== null ? `${totalCount}/${col.wipLimit}` : String(totalCount)}
                    </span>
                  </div>

                  {quickAddColId === col.id && (
                    <form onSubmit={(e) => handleQuickAddSubmit(e, col.id)}>
                      <input
                        aria-label={`New card title in ${col.title}`}
                        className="pc-kanban-input"
                        placeholder="Card title..."
                        value={quickAddTitle}
                        onChange={(e) => setQuickAddTitle(e.target.value)}
                      />
                    </form>
                  )}

                  <div role="list" aria-label={`${col.title} cards`} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {colCards.map((card, cardIdx) => (
                      <KanbanCard
                        key={card.id}
                        card={card}
                        isFocused={nav.activeCardId === card.id}
                        onFocus={() =>
                          setNav({ columnIndex: colIdx, cardIndex: cardIdx, activeCardId: card.id })
                        }
                        onOpen={(c) => setOpenCardId(c.id)}
                        onDragStart={setDragCardId}
                        renderBadge={renderCardBadge}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {openCard && (
        <CardDetailDialog
          card={openCard}
          onSave={(updated) => onChange(updateCard(state, updated))}
          onAddComment={(id, cm) => onChange(addCardComment(state, id, cm))}
          onClose={() => setOpenCardId(null)}
        />
      )}

      {helpOpen && <ShortcutsHelpDialog onClose={() => setHelpOpen(false)} />}
    </div>
  );
}
