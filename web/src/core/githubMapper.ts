import { createCard } from './operations';
import type { ActorRef, GitHubIssuePayload, KanbanCard, Priority, StoryPoints } from './types';

const POINTS_TO_SIZE: Record<StoryPoints, string> = {
  1: 'XS',
  2: 'S',
  3: 'M',
  5: 'L',
  8: 'XL',
};

const SIZE_TO_POINTS: Record<string, StoryPoints> = {
  XS: 1,
  S: 2,
  M: 3,
  L: 5,
  XL: 8,
};

const CLOSED_COLUMNS = new Set(['done', 'deprecated']);

export function cardToGitHubIssue(card: KanbanCard): GitHubIssuePayload {
  const baseLabels = card.labels.filter(
    (l) => !l.startsWith('priority:') && !l.startsWith('size:') && !l.startsWith('column:'),
  );
  const labels = [
    `priority:${card.priority}`,
    ...(card.points !== null ? [`size:${POINTS_TO_SIZE[card.points]}`] : []),
    `column:${card.columnId}`,
    ...baseLabels,
  ];
  const assignees = card.assignees.map((a) => (a.kind === 'agent' ? `agent:${a.id}` : a.id));
  return {
    number: card.githubIssueNumber ?? 0,
    title: card.title,
    body: card.description,
    state: CLOSED_COLUMNS.has(card.columnId) ? 'closed' : 'open',
    labels: Array.from(new Set(labels)),
    assignees,
  };
}

function parsePriority(labels: string[]): Priority {
  const found = labels.find((l) => l.startsWith('priority:'));
  const value = found?.slice('priority:'.length);
  if (value === 'P0' || value === 'P1' || value === 'P2') return value;
  return 'P1';
}

function parsePoints(labels: string[]): StoryPoints | null {
  const found = labels.find((l) => l.startsWith('size:'));
  const value = found?.slice('size:'.length).toUpperCase();
  if (value && value in SIZE_TO_POINTS) return SIZE_TO_POINTS[value];
  return null;
}

function parseColumn(labels: string[], state: 'open' | 'closed', defaultColumnId: string): string {
  const found = labels.find((l) => l.startsWith('column:'));
  if (found) return found.slice('column:'.length);
  return state === 'closed' ? 'done' : defaultColumnId;
}

function parseAssignee(raw: string): ActorRef {
  if (raw.startsWith('agent:')) {
    const id = raw.slice('agent:'.length);
    return { id, name: id, kind: 'agent' };
  }
  return { id: raw, name: raw, kind: 'human' };
}

export function githubIssueToCard(
  issue: GitHubIssuePayload,
  defaultColumnId = 'backlog',
): KanbanCard {
  const priority = parsePriority(issue.labels);
  const points = parsePoints(issue.labels);
  const columnId = parseColumn(issue.labels, issue.state, defaultColumnId);
  const extraLabels = issue.labels.filter(
    (l) => !l.startsWith('priority:') && !l.startsWith('size:') && !l.startsWith('column:'),
  );
  return createCard({
    id: `gh-${issue.number}`,
    columnId,
    title: issue.title,
    description: issue.body,
    priority,
    points,
    labels: extraLabels,
    assignees: issue.assignees.map(parseAssignee),
    githubIssueNumber: issue.number,
  });
}
