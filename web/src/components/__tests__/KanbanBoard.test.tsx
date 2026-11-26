import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  KanbanBoard,
  createCard,
  createDefaultWorkflowBoard,
  type BoardState,
} from '../../index';

function makeBoard(): BoardState {
  return {
    schemaVersion: 1,
    config: createDefaultWorkflowBoard('ui-board', 'Delivery Board'),
    cards: [
      createCard({
        id: 'c1',
        columnId: 'backlog',
        title: 'Build keyboard DnD',
        priority: 'P0',
        points: 8,
        labels: ['ai:hitl'],
        assignees: [{ id: 'agent-1', name: 'CoderAgent', kind: 'agent' }],
      }),
      createCard({
        id: 'c2',
        columnId: 'ready',
        title: 'Verify ARIA live region',
        priority: 'P1',
        points: 3,
        labels: ['ai:autonomous'],
      }),
    ],
  };
}

function Harness({ onReject }: { onReject?: () => void }) {
  const [state, setState] = useState<BoardState>(makeBoard);
  return <KanbanBoard state={state} onChange={setState} onMoveRejected={onReject} />;
}

describe('KanbanBoard React UI', () => {
  it('renders cards with XL needs-decomposition badge and supports keyboard DnD with ARIA announcement', () => {
    render(<Harness />);
    expect(screen.getByText('needs-decomposition')).toBeInTheDocument();
    expect(screen.getByText('Agent: CoderAgent')).toBeInTheDocument();

    const board = screen.getByRole('region', { name: 'Delivery Board kanban board' });
    fireEvent.keyDown(board, { key: 'ArrowRight', shiftKey: true });

    expect(screen.getByTestId('kanban-live-region')).toHaveTextContent(
      'Moved "Build keyboard DnD" to Ready.',
    );
  });

  it('opens CardDetailDialog on Enter and ShortcutsHelpDialog on ?', () => {
    render(<Harness />);
    const board = screen.getByRole('region', { name: 'Delivery Board kanban board' });

    fireEvent.keyDown(board, { key: 'Enter' });
    expect(screen.getByRole('dialog', { name: /Edit card Build keyboard DnD/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    fireEvent.keyDown(board, { key: '?' });
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });

  it('announces WIP rejection when moving into a full column', () => {
    const onReject = vi.fn();
    const fullBoard: BoardState = {
      schemaVersion: 1,
      config: {
        ...createDefaultWorkflowBoard('wip-test', 'WIP Board'),
        columns: [
          { id: 'backlog', title: 'Backlog', wipLimit: null },
          { id: 'ready', title: 'Ready', wipLimit: 1 },
        ],
        allowedTransitions: { backlog: ['ready'], ready: ['backlog'] },
      },
      cards: [
        createCard({ id: 'c1', columnId: 'backlog', title: 'Card One' }),
        createCard({ id: 'c2', columnId: 'ready', title: 'Card Two' }),
      ],
    };
    render(<KanbanBoard state={fullBoard} onChange={() => {}} onMoveRejected={onReject} />);
    const board = screen.getByRole('region', { name: 'WIP Board kanban board' });
    fireEvent.keyDown(board, { key: 'ArrowRight', shiftKey: true });

    expect(onReject).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('kanban-live-region')).toHaveTextContent(/WIP limit/i);
  });
});
