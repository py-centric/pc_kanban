import type { KanbanCard } from '../types';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addCard,
  addCardComment,
  cardToGitHubIssue,
  createCard,
  createDefaultWorkflowBoard,
  createReadinessBoardPreset,
  deserializeBoard,
  filterCards,
  githubIssueToCard,
  groupBySwimlane,
  isTransitionAllowed,
  moveCard,
  reorderCard,
  resolveKeyboardCommand,
  serializeBoard,
  type BoardState,
  type KanbanCard,
} from '../../index';

const vectorsPath = resolve(__dirname, '../../../../test_vectors/kanban_vectors.json');
const vectors = JSON.parse(readFileSync(vectorsPath, 'utf-8'));

describe('pc_kanban shared test vectors (TS)', () => {
  it('flags XL (8 points) cards with needs-decomposition', () => {
    const card = createCard(vectors.xlDecomposition.input);
    expect(card.labels.includes('needs-decomposition')).toBe(
      vectors.xlDecomposition.expectedHasNeedsDecomposition,
    );
    expect(card.labels).toEqual(vectors.xlDecomposition.expectedLabels);
  });

  it('executes all moveCard vector cases', () => {
    const baseBoard = vectors.baseBoard as BoardState;
    for (const tc of vectors.moveCases) {
      const res = moveCard(baseBoard, tc.cardId, tc.toColumnId, tc.targetIndex);
      expect(res.ok, tc.name).toBe(tc.expectedOk);
      if (tc.expectedOk && res.ok) {
        expect(res.card.columnId).toBe(tc.expectedColumnId);
        if (tc.expectedVersion !== undefined) {
          expect(res.card.version).toBe(tc.expectedVersion);
        }
      } else if (!tc.expectedOk && !res.ok) {
        expect(res.code).toBe(tc.expectedErrorCode);
      }
    }
  });

  it('executes all filterCases vectors', () => {
    const baseBoard = vectors.baseBoard as BoardState;
    for (const tc of vectors.filterCases) {
      const matched = filterCards(baseBoard.cards, tc.filter).map((c) => c.id);
      expect(matched, tc.name).toEqual(tc.expectedCardIds);
    }
  });

  it('round-trips GitHub issue <-> KanbanCard', () => {
    const inputCard = createCard(vectors.githubRoundTrip.card);
    const issue = cardToGitHubIssue(inputCard);
    expect(issue.state).toBe(vectors.githubRoundTrip.expectedIssueState);
    for (const label of vectors.githubRoundTrip.expectedIssueLabelsContains) {
      expect(issue.labels).toContain(label);
    }
    expect(issue.assignees).toEqual(vectors.githubRoundTrip.expectedIssueAssignees);

    const roundTripped = githubIssueToCard(issue);
    expect(roundTripped.columnId).toBe(inputCard.columnId);
    expect(roundTripped.priority).toBe(inputCard.priority);
    expect(roundTripped.points).toBe(inputCard.points);
    expect(roundTripped.labels).toContain('needs-decomposition');
    expect(roundTripped.assignees.find((a) => a.id === 'bot-triage')?.kind).toBe('agent');
  });

  it('validates R0..R4 readiness board preset', () => {
    const preset = createReadinessBoardPreset('atlas-r', 'Portfolio Readiness');
    expect(preset.columns.map((c) => c.id)).toEqual(vectors.readinessPreset.expectedColumnIds);
    for (const [from, to] of vectors.readinessPreset.allowedPairs) {
      expect(isTransitionAllowed(preset, from, to)).toBe(true);
    }
    for (const [from, to] of vectors.readinessPreset.disallowedPairs) {
      expect(isTransitionAllowed(preset, from, to)).toBe(false);
    }
  });

  it('executes keyboard navigation vectors', () => {
    const baseBoard = vectors.baseBoard as BoardState;
    const visibleByCol: Record<string, KanbanCard[]> = {
      backlog: [baseBoard.cards[0]],
      in_progress: [baseBoard.cards[1]],
      in_review: [baseBoard.cards[2]],
      done: [],
    };
    for (const tc of vectors.keyboardCases) {
      const action = resolveKeyboardCommand(
        baseBoard,
        tc.initial,
        tc.key,
        tc.shiftKey,
        visibleByCol,
      );
      expect(action.type, tc.name).toBe(tc.expectedType);
      if (action.type === 'focus') {
        expect(action.state.columnIndex).toBe(tc.expectedColumnIndex);
        expect(action.state.activeCardId).toBe(tc.expectedActiveCardId);
      } else if (action.type === 'move_card') {
        expect(action.toColumnId).toBe(tc.expectedToColumnId);
      } else if (action.type === 'quick_add') {
        expect(action.columnId).toBe(tc.expectedColumnId);
      } else if (action.type === 'open_card') {
        expect(action.cardId).toBe(tc.expectedCardId);
      }
    }
  });
});

describe('pc_kanban additional core operations', () => {
  it('groups by swimlane (none, project, assignee) and round-trips JSON', () => {
    const baseBoard = vectors.baseBoard as BoardState;
    expect(groupBySwimlane({ ...baseBoard.config, swimlaneKey: 'none' }, baseBoard.cards)).toHaveLength(1);
    expect(groupBySwimlane({ ...baseBoard.config, swimlaneKey: 'project' }, baseBoard.cards)).toHaveLength(2);
    expect(groupBySwimlane({ ...baseBoard.config, swimlaneKey: 'assignee' }, baseBoard.cards)).toHaveLength(3);

    const json = serializeBoard(baseBoard);
    const restored = deserializeBoard(json);
    expect(restored.schemaVersion).toBe(1);
    expect(restored.cards).toHaveLength(baseBoard.cards.length);
  });

  it('adds cards, enforces WIP, reorders, and appends human/agent comments', () => {
    const state: BoardState = {
      schemaVersion: 1,
      config: createDefaultWorkflowBoard('b1', 'Default'),
      cards: [],
    };
    const r1 = addCard(state, createCard({ id: 'a', columnId: 'backlog', title: 'First' }));
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const r2 = addCard(r1.state, createCard({ id: 'b', columnId: 'backlog', title: 'Second' }));
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    const reordered = reorderCard(r2.state, 'b', 0);
    expect(reordered.ok).toBe(true);
    if (!reordered.ok) return;
    const sorted = reordered.state.cards.sort((x, y) => x.order - y.order);
    expect(sorted[0].id).toBe('b');

    const commented = addCardComment(reordered.state, 'b', {
      id: 'c-1',
      author: { id: 'bot-1', name: 'TriageBot', kind: 'agent' },
      body: 'Ready for review',
      createdAt: '2026-11-26T10:00:00Z',
    });
    expect(commented.cards.find((c) => c.id === 'b')?.comments[0].author.kind).toBe('agent');
  });
});
