import React, { useState } from 'react';
import {
  VALID_STORY_POINTS,
  type ActorKind,
  type CardComment,
  type KanbanCard,
  type Priority,
  type StoryPoints,
} from '../core/types';

export interface CardDetailDialogProps {
  card: KanbanCard;
  onSave: (updated: KanbanCard) => void;
  onAddComment: (cardId: string, comment: CardComment) => void;
  onClose: () => void;
}

export function CardDetailDialog({
  card,
  onSave,
  onAddComment,
  onClose,
}: CardDetailDialogProps) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [priority, setPriority] = useState<Priority>(card.priority);
  const [points, setPoints] = useState<StoryPoints | ''>(card.points ?? '');
  const [commentBody, setCommentBody] = useState('');
  const [authorKind, setAuthorKind] = useState<ActorKind>('human');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...card,
      title: title.trim() || card.title,
      description,
      priority,
      points: points === '' ? null : points,
    });
    onClose();
  };

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    onAddComment(card.id, {
      id: `cm-${Date.now()}`,
      author: {
        id: authorKind === 'agent' ? 'agent-local' : 'human-local',
        name: authorKind === 'agent' ? 'Agent' : 'User',
        kind: authorKind,
      },
      body: commentBody.trim(),
      createdAt: new Date().toISOString(),
    });
    setCommentBody('');
  };

  return (
    <div
      className="pc-kanban-dialog-backdrop"
      role="presentation"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={`Edit card ${card.title}`} className="pc-kanban-dialog">
        <h2>Card Details</h2>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label>
            Title
            <input
              className="pc-kanban-input"
              aria-label="Card title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Description
            <textarea
              className="pc-kanban-input"
              aria-label="Card description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              aria-label="Card priority"
              className="pc-kanban-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <option value="P0">P0</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
            </select>
            <select
              aria-label="Story points"
              className="pc-kanban-select"
              value={points}
              onChange={(e) =>
                setPoints(e.target.value === '' ? '' : (Number(e.target.value) as StoryPoints))
              }
            >
              <option value="">No points</option>
              {VALID_STORY_POINTS.map((p) => (
                <option key={p} value={p}>
                  {p} pts{p === 8 ? ' (XL)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="pc-kanban-btn pc-kanban-btn--primary">
              Save
            </button>
            <button type="button" className="pc-kanban-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </form>

        <section aria-label="Comments">
          <h3>Comments ({card.comments.length})</h3>
          <ul>
            {card.comments.map((cm) => (
              <li key={cm.id}>
                <strong>
                  [{cm.author.kind}] {cm.author.name}:
                </strong>{' '}
                {cm.body}
              </li>
            ))}
          </ul>
          <form onSubmit={handleComment} style={{ display: 'flex', gap: 8 }}>
            <select
              aria-label="Comment author kind"
              className="pc-kanban-select"
              value={authorKind}
              onChange={(e) => setAuthorKind(e.target.value as ActorKind)}
            >
              <option value="human">Human</option>
              <option value="agent">Agent</option>
            </select>
            <input
              aria-label="Add comment"
              className="pc-kanban-input"
              placeholder="Write a comment..."
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
            />
            <button type="submit" className="pc-kanban-btn">
              Post
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
