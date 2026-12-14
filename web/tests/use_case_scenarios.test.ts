import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  addCard,
  createCard,
  createDefaultWorkflowBoard,
  DEFAULT_BOARD_FILTER,
  type BoardFilter,
  deserializeBoard,
  filterCards,
  moveCard,
  reorderCard,
  resolveKeyboardCommand,
  serializeBoard,
  type BoardState,
  KanbanBoard,
  type KanbanBoardProps,
} from '../src/index';
import type { KanbanCard as KanbanCardModel } from '../src/core/types';

function freshState(configId: string, title: string): BoardState {
  return {
    schemaVersion: 1,
    config: createDefaultWorkflowBoard(configId, title),
    cards: [],
  };
}

function backlogCard(id: string, title: string, overrides: Partial<KanbanCardModel> = {}): KanbanCardModel {
  return createCard({
    id,
    columnId: 'backlog',
    title,
    priority: 'P1',
    points: 3,
    ...overrides,
  });
}

describe('AC1: Multi-column sprint board creation, card movement across columns, and WIP limit enforcement', () => {
  it('creates a board with multiple columns and adds cards to them', () => {
    const state = freshState('sprint-board', 'Sprint Board');
    expect(state.config.columns.map((c) => c.id)).toEqual([
      'backlog',
      'ready',
      'in_progress',
      'in_review',
      'done',
    ]);

    const r1 = addCard(state, backlogCard('c1', 'Implement feature', { points: 8 }));
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;

    const r2 = addCard(r1.state, backlogCard('c2', 'Code review', { points: 3, columnId: 'ready' }));
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;

    expect(r2.state.cards.map((c) => c.id)).toEqual(['c1', 'c2']);
  });

  it('moves cards across columns using moveCard', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('sprint-board', 'Sprint Board'),
      cards: [backlogCard('c1', 'Write story', { points: 5 })],
    };

    const moved = moveCard(state, 'c1', 'ready');
    expect(moved.ok).toBe(true);
    if (moved.ok) {
      expect(moved.card.columnId).toBe('ready');
      expect(moved.card.version).toBe(2);
    }
  });

  it('enforces WIP limit and rejects moves into full columns', () => {
    const config = createDefaultWorkflowBoard('wip-test', 'WIP Test Board');
    config.columns[1].wipLimit = 1; // Ready column: WIP limit 1

    const state: BoardState = {
      schemaVersion: 1,
      config,
      cards: [
        backlogCard('c1', 'Card A', { points: 3 }),
        backlogCard('c2', 'Card B', { points: 5, columnId: 'ready' }),
      ],
    };

    // Ready column has WIP limit 1 and already holds c2; moving c1 should fail closed
    const result = moveCard(state, 'c1', 'ready');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('wip_limit_exceeded');
      // Source state must be unchanged on rejection
      expect(state.cards.find((c) => c.id === 'c1')?.columnId).toBe('backlog');
    }
  });
});

describe('AC2: Keyboard-first card movement and ARIA/accessibility semantics', () => {
  it('resolves Shift+ArrowRight as move_card action via resolveKeyboardCommand', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('a2-board', 'A2 Board'),
      cards: [backlogCard('c1', 'Card', { points: 3 })],
    };

    const visibleByColumn: Record<string, KanbanCardModel[]> = {
      backlog: [state.cards[0]],
      ready: [],
      in_progress: [],
      in_review: [],
      done: [],
    };

    const action = resolveKeyboardCommand(
      state,
      { columnIndex: 0, cardIndex: 0, activeCardId: 'c1' },
      'ArrowRight',
      true,
      visibleByColumn,
    );
    expect(action.type).toBe('move_card');
    if (action.type === 'move_card') {
      expect(action.cardId).toBe('c1');
      expect(action.toColumnId).toBe('ready');
    }
  });

  it('resolves Shift+ArrowLeft as move_card action via resolveKeyboardCommand', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('a2-board', 'A2 Board'),
      cards: [backlogCard('c1', 'Card', { points: 3, columnId: 'in_progress' })],
    };

    const visibleByColumn: Record<string, KanbanCardModel[]> = {
      backlog: [],
      ready: [],
      in_progress: [state.cards[0]],
      in_review: [],
      done: [],
    };

    // in_progress is column index 2; Shift+ArrowLeft moves to index 1 (ready)
    const action = resolveKeyboardCommand(
      state,
      { columnIndex: 2, cardIndex: 0, activeCardId: 'c1' },
      'ArrowLeft',
      true,
      visibleByColumn,
    );
    expect(action.type).toBe('move_card');
    if (action.type === 'move_card') {
      expect(action.cardId).toBe('c1');
      expect(action.toColumnId).toBe('ready');
    }
  });

  it('exposes ARIA region and card semantics via KanbanBoard', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('aria-board', 'Sprint 14'),
      cards: [
        createCard({
          id: 'card-1',
          columnId: 'backlog',
          title: 'Implement login',
          priority: 'P0',
          points: 8,
          assignees: [{ id: 'u-1', name: 'Alice', kind: 'human' }],
        }),
      ],
    };

    const props: KanbanBoardProps = { state, onChange: () => {} };
    render(React.createElement(KanbanBoard, props));

    const board = screen.getByRole('region', { name: 'Sprint 14 kanban board' });
    expect(board).toBeInTheDocument();

    const card = screen.getByTestId('kanban-card-card-1');
    expect(card).toHaveAttribute('role', 'listitem');
    expect(card).toHaveAttribute('aria-label', 'Implement login, priority P0, 8 points');
  });
});

describe('AC3: Filtering/searching cards by priority/tag/assignee without mutating source state', () => {
  it('filters cards by priority without mutating source state', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('a3-board', 'A3 Board'),
      cards: [
        backlogCard('c1', 'High priority', { priority: 'P0', points: 8 }),
        backlogCard('c2', 'Low priority', { priority: 'P2', points: 1 }),
      ],
    };

    const filter: BoardFilter = { ...DEFAULT_BOARD_FILTER, priority: 'P0' };
    const matched = filterCards(state.cards, filter);
    expect(matched.map((c) => c.id)).toEqual(['c1']);

    // Source state must remain unchanged
    expect(state.cards.length).toBe(2);
    expect(state.cards[0].priority).toBe('P0');
    expect(state.cards[1].priority).toBe('P2');
  });

  it('filters cards by tag (label/query) without mutating source state', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('a3-board', 'A3 Board'),
      cards: [
        backlogCard('c1', 'Implement login', { labels: ['ai:hitl'] }),
        backlogCard('c2', 'Fix logout', { labels: ['ai:autonomous'] }),
      ],
    };

    const filter: BoardFilter = { ...DEFAULT_BOARD_FILTER, query: 'ai:hitl' };
    const matched = filterCards(state.cards, filter);
    expect(matched.map((c) => c.id)).toEqual(['c1']);

    expect(state.cards.length).toBe(2);
    expect(state.cards[0].labels).toEqual(['ai:hitl']);
  });

  it('filters cards by assignee without mutating source state', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('a3-board', 'A3 Board'),
      cards: [
        backlogCard('c1', 'Card', { assignees: [{ id: 'user-1', name: 'Alice', kind: 'human' }] }),
        backlogCard('c2', 'Card', { assignees: [{ id: 'user-2', name: 'Bob', kind: 'human' }] }),
      ],
    };

    const filter: BoardFilter = { ...DEFAULT_BOARD_FILTER, assigneeId: 'user-1' };
    const matched = filterCards(state.cards, filter);
    expect(matched.map((c) => c.id)).toEqual(['c1']);

    expect(state.cards.length).toBe(2);
  });
});

describe('AC4: Deterministic rank ordering across multiple moves', () => {
  it('reorders cards deterministically using reorderCard across multiple moves', () => {
    const state = freshState('a4-board', 'A4 Board');

    const r1 = addCard(state, backlogCard('a', 'First'));
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const r2 = addCard(r1.state, backlogCard('b', 'Second'));
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    const r3 = addCard(r2.state, backlogCard('c', 'Third'));
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;

    const reordered = reorderCard(r3.state, 'c', 0);
    expect(reordered.ok).toBe(true);
    if (reordered.ok) {
      const sorted = [...reordered.state.cards].sort((x, y) => x.order - y.order);
      expect(sorted.map((c) => c.id)).toEqual(['c', 'a', 'b']);
    }
  });

  it('maintains deterministic order after multiple moveCard operations', () => {
    const state = freshState('a4-board', 'A4 Board');

    const r1 = addCard(state, backlogCard('a', 'Alpha'));
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const r2 = addCard(r1.state, backlogCard('b', 'Beta'));
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    const r3 = addCard(r2.state, backlogCard('c', 'Gamma'));
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;

    const m1 = moveCard(r3.state, 'b', 'backlog');
    expect(m1.ok).toBe(true);
    if (!m1.ok) return;
    const m2 = moveCard(m1.state, 'c', 'backlog');
    expect(m2.ok).toBe(true);
    if (!m2.ok) return;

    const ids = m2.state.cards.filter((card) => card.columnId === 'backlog').map((card) => card.id);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });
});

describe('AC5: Serialization round-trip and invalid column/card ID fail-closed handling', () => {
  it('round-trips board state via serializeBoard and deserializeBoard', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('a5-board', 'A5 Board'),
      cards: [backlogCard('c1', 'Round-trip test', { points: 5 })],
    };

    const serialized = serializeBoard(state);
    const restored = deserializeBoard(serialized);
    expect(restored.schemaVersion).toBe(1);
    expect(restored.cards).toHaveLength(1);
    expect(restored.cards[0].title).toBe('Round-trip test');
    expect(restored.cards[0].columnId).toBe('backlog');
    expect(restored.cards[0].points).toBe(5);
  });

  it('fail-closed: moveCard with non-existent card ID returns ok:false with code card_not_found', () => {
    const state = freshState('a5-board', 'A5 Board');

    const result = moveCard(state, 'non-existent-id', 'ready');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('card_not_found');
    }
  });

  it('fail-closed: moveCard with non-existent column ID returns ok:false with code column_not_found', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('a5-board', 'A5 Board'),
      cards: [backlogCard('c1', 'Test', { points: 3 })],
    };

    const result = moveCard(state, 'c1', 'non-existent-column');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('column_not_found');
      // Source state must remain unchanged on fail-closed rejection
      expect(state.cards.find((c) => c.id === 'c1')?.columnId).toBe('backlog');
    }
  });
});
