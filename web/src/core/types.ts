export const KANBAN_SCHEMA_VERSION = 1 as const;

export const VALID_STORY_POINTS = [1, 2, 3, 5, 8] as const;
export type StoryPoints = (typeof VALID_STORY_POINTS)[number];

export const XL_STORY_POINTS: StoryPoints = 8;
export const NEEDS_DECOMPOSITION_LABEL = 'needs-decomposition' as const;

export type Priority = 'P0' | 'P1' | 'P2';
export type AiExecutionLabel = 'ai:autonomous' | 'ai:hitl' | 'ai:human-only';
export type ActorKind = 'human' | 'agent';
export type SwimlaneKey = 'none' | 'project' | 'assignee';

export interface ActorRef {
  id: string;
  name: string;
  kind: ActorKind;
}

export interface CardComment {
  id: string;
  author: ActorRef;
  body: string;
  createdAt: string;
}

export interface KanbanCard {
  id: string;
  columnId: string;
  title: string;
  description: string;
  priority: Priority;
  points: StoryPoints | null;
  labels: string[];
  assignees: ActorRef[];
  project: string | null;
  dueDate: string | null;
  order: number;
  version: number;
  comments: CardComment[];
  githubIssueNumber: number | null;
}

export interface CreateCardInput {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  priority?: Priority;
  points?: StoryPoints | null;
  labels?: string[];
  assignees?: ActorRef[];
  project?: string | null;
  dueDate?: string | null;
  order?: number;
  version?: number;
  comments?: CardComment[];
  githubIssueNumber?: number | null;
}

export interface KanbanColumn {
  id: string;
  title: string;
  wipLimit: number | null;
  description?: string;
}

export interface BoardConfig {
  id: string;
  title: string;
  columns: KanbanColumn[];
  allowedTransitions: Record<string, string[]>;
  swimlaneKey: SwimlaneKey;
}

export interface BoardState {
  schemaVersion: number;
  config: BoardConfig;
  cards: KanbanCard[];
}

export interface BoardFilter {
  query: string;
  priority: Priority | 'all';
  aiLabel: AiExecutionLabel | 'all';
  assigneeId: string | 'all';
  project: string | 'all';
}

export const DEFAULT_BOARD_FILTER: BoardFilter = {
  query: '',
  priority: 'all',
  aiLabel: 'all',
  assigneeId: 'all',
  project: 'all',
};

export type MoveErrorCode =
  | 'card_not_found'
  | 'column_not_found'
  | 'illegal_transition'
  | 'wip_limit_exceeded';

export type MoveResult =
  | {
      ok: true;
      state: BoardState;
      card: KanbanCard;
      announcement: string;
    }
  | {
      ok: false;
      code: MoveErrorCode;
      message: string;
      columnId?: string;
      wipCount?: number;
      wipLimit?: number;
    };

export interface SwimlaneGroup {
  id: string;
  label: string;
  cardsByColumn: Record<string, KanbanCard[]>;
}

export interface KeyboardNavState {
  columnIndex: number;
  cardIndex: number;
  activeCardId: string | null;
}

export type KeyboardNavAction =
  | { type: 'focus'; state: KeyboardNavState; announcement: string }
  | { type: 'move_card'; cardId: string; toColumnId: string; announcement: string }
  | { type: 'quick_add'; columnId: string }
  | { type: 'focus_search' }
  | { type: 'open_card'; cardId: string }
  | { type: 'toggle_help' }
  | { type: 'noop' };

export interface GitHubIssuePayload {
  number: number;
  title: string;
  body: string;
  state: 'open' | 'closed';
  labels: string[];
  assignees: string[];
  updatedAt?: string;
}
