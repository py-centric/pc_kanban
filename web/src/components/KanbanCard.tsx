import React from 'react';
import { NEEDS_DECOMPOSITION_LABEL, type KanbanCard as KanbanCardModel } from '../core/types';

export interface KanbanCardProps {
  card: KanbanCardModel;
  isFocused: boolean;
  onFocus: () => void;
  onOpen: (card: KanbanCardModel) => void;
  onDragStart: (cardId: string) => void;
  renderBadge?: (card: KanbanCardModel) => React.ReactNode;
}

export function KanbanCard({
  card,
  isFocused,
  onFocus,
  onOpen,
  onDragStart,
  renderBadge,
}: KanbanCardProps) {
  const needsDecomp = card.labels.includes(NEEDS_DECOMPOSITION_LABEL);
  const aiLabels = card.labels.filter((l) => l.startsWith('ai:'));

  return (
    <article
      role="listitem"
      tabIndex={isFocused ? 0 : -1}
      draggable
      data-testid={`kanban-card-${card.id}`}
      aria-label={`${card.title}, priority ${card.priority}${card.points ? `, ${card.points} points` : ''}`}
      className={`pc-kanban-card${isFocused ? ' pc-kanban-card--active' : ''}`}
      onFocus={onFocus}
      onClick={() => onOpen(card)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', card.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(card.id);
      }}
    >
      <div className="pc-kanban-badges">
        <span className={`pc-kanban-badge pc-kanban-badge--priority-${card.priority}`}>
          {card.priority}
        </span>
        {card.points !== null && (
          <span className="pc-kanban-badge">{card.points} pts</span>
        )}
        {needsDecomp && (
          <span className="pc-kanban-badge pc-kanban-badge--warn">needs-decomposition</span>
        )}
        {aiLabels.map((label) => (
          <span key={label} className="pc-kanban-badge pc-kanban-badge--accent">
            {label}
          </span>
        ))}
        {renderBadge ? renderBadge(card) : null}
      </div>

      <strong>{card.title}</strong>

      <div className="pc-kanban-badges">
        {card.assignees.map((actor) => (
          <span key={actor.id} className="pc-kanban-badge">
            {actor.kind === 'agent' ? 'Agent: ' : ''}
            {actor.name}
          </span>
        ))}
        {card.dueDate && <span className="pc-kanban-badge">Due {card.dueDate}</span>}
        {card.comments.length > 0 && (
          <span className="pc-kanban-badge">{card.comments.length} comments</span>
        )}
      </div>
    </article>
  );
}
