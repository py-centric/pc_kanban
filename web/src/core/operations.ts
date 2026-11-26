import {
  KANBAN_SCHEMA_VERSION,
  NEEDS_DECOMPOSITION_LABEL,
  VALID_STORY_POINTS,
  XL_STORY_POINTS,
  type BoardConfig,
  type BoardFilter,
  type BoardState,
  type CardComment,
  type CreateCardInput,
  type KanbanCard,
  type MoveResult,
  type StoryPoints,
  type SwimlaneGroup,
} from './types';

export function isValidStoryPoints(value: number): value is StoryPoints {
  return (VALID_STORY_POINTS as readonly number[]).includes(value);
}

export function normalizeCardLabels(labels: string[], points: StoryPoints | null): string[] {
  const unique = Array.from(new Set(labels.map((l) => l.trim()).filter(Boolean)));
  if (points === XL_STORY_POINTS && !unique.includes(NEEDS_DECOMPOSITION_LABEL)) {
    unique.push(NEEDS_DECOMPOSITION_LABEL);
  }
  return unique;
}

export function createCard(input: CreateCardInput): KanbanCard {
  const points = input.points ?? null;
  if (points !== null && !isValidStoryPoints(points)) {
    throw new Error(`Invalid story points: ${String(points)}. Allowed: 1, 2, 3, 5, 8.`);
  }
  return {
    id: input.id,
    columnId: input.columnId,
    title: input.title.trim(),
    description: input.description ?? '',
    priority: input.priority ?? 'P1',
    points,
    labels: normalizeCardLabels(input.labels ?? [], points),
    assignees: [...(input.assignees ?? [])],
    project: input.project ?? null,
    dueDate: input.dueDate ?? null,
    order: input.order ?? 1000,
    version: input.version ?? 1,
    comments: [...(input.comments ?? [])],
    githubIssueNumber: input.githubIssueNumber ?? null,
  };
}

export function getCardsInColumn(cards: KanbanCard[], columnId: string): KanbanCard[] {
  return cards
    .filter((card) => card.columnId === columnId)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function isTransitionAllowed(
  config: BoardConfig,
  fromColumnId: string,
  toColumnId: string,
): boolean {
  if (fromColumnId === toColumnId) {
    return true;
  }
  const allowed = config.allowedTransitions[fromColumnId];
  if (!allowed) {
    return true;
  }
  return allowed.includes(toColumnId);
}

export function addCard(state: BoardState, card: KanbanCard): MoveResult {
  const column = state.config.columns.find((c) => c.id === card.columnId);
  if (!column) {
    return {
      ok: false,
      code: 'column_not_found',
      message: `Column "${card.columnId}" does not exist.`,
      columnId: card.columnId,
    };
  }
  const existing = getCardsInColumn(state.cards, card.columnId);
  if (column.wipLimit !== null && existing.length >= column.wipLimit) {
    return {
      ok: false,
      code: 'wip_limit_exceeded',
      message: `Column "${column.title}" reached WIP limit (${existing.length}/${column.wipLimit}).`,
      columnId: column.id,
      wipCount: existing.length,
      wipLimit: column.wipLimit,
    };
  }
  const nextOrder = existing.length > 0 ? existing[existing.length - 1].order + 1000 : 1000;
  const normalized = createCard({ ...card, order: nextOrder });
  const nextState: BoardState = { ...state, cards: [...state.cards, normalized] };
  return {
    ok: true,
    state: nextState,
    card: normalized,
    announcement: `Added "${normalized.title}" to ${column.title}.`,
  };
}

function reindexColumnCards(ordered: KanbanCard[]): Map<string, number> {
  const map = new Map<string, number>();
  ordered.forEach((card, idx) => {
    map.set(card.id, (idx + 1) * 1000);
  });
  return map;
}

export function moveCard(
  state: BoardState,
  cardId: string,
  toColumnId: string,
  targetIndex?: number,
): MoveResult {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) {
    return { ok: false, code: 'card_not_found', message: `Card "${cardId}" not found.` };
  }
  const targetCol = state.config.columns.find((c) => c.id === toColumnId);
  if (!targetCol) {
    return {
      ok: false,
      code: 'column_not_found',
      message: `Column "${toColumnId}" not found.`,
      columnId: toColumnId,
    };
  }
  const sameColumn = card.columnId === toColumnId;
  if (!sameColumn && !isTransitionAllowed(state.config, card.columnId, toColumnId)) {
    return {
      ok: false,
      code: 'illegal_transition',
      message: `Transition from "${card.columnId}" to "${toColumnId}" is not allowed.`,
      columnId: toColumnId,
    };
  }
  const destCards = getCardsInColumn(state.cards, toColumnId).filter((c) => c.id !== cardId);
  if (!sameColumn && targetCol.wipLimit !== null && destCards.length >= targetCol.wipLimit) {
    return {
      ok: false,
      code: 'wip_limit_exceeded',
      message: `Column "${targetCol.title}" reached WIP limit (${destCards.length}/${targetCol.wipLimit}).`,
      columnId: targetCol.id,
      wipCount: destCards.length,
      wipLimit: targetCol.wipLimit,
    };
  }
  const insertAt =
    targetIndex === undefined
      ? destCards.length
      : Math.max(0, Math.min(targetIndex, destCards.length));
  const updatedCard: KanbanCard = {
    ...card,
    columnId: toColumnId,
    version: card.version + 1,
  };
  const nextDestOrder = [...destCards];
  nextDestOrder.splice(insertAt, 0, updatedCard);
  const orderMap = reindexColumnCards(nextDestOrder);
  const finalCard: KanbanCard = { ...updatedCard, order: orderMap.get(cardId) ?? 1000 };
  const nextCards = state.cards.map((c) => {
    if (c.id === cardId) return finalCard;
    if (c.columnId === toColumnId) return { ...c, order: orderMap.get(c.id) ?? c.order };
    return c;
  });
  return {
    ok: true,
    state: { ...state, cards: nextCards },
    card: finalCard,
    announcement: `Moved "${finalCard.title}" to ${targetCol.title}.`,
  };
}

export function reorderCard(state: BoardState, cardId: string, targetIndex: number): MoveResult {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) {
    return { ok: false, code: 'card_not_found', message: `Card "${cardId}" not found.` };
  }
  return moveCard(state, cardId, card.columnId, targetIndex);
}

export function updateCard(state: BoardState, card: KanbanCard): BoardState {
  const normalized = createCard({ ...card, version: card.version + 1 });
  return {
    ...state,
    cards: state.cards.map((c) => (c.id === card.id ? normalized : c)),
  };
}

export function addCardComment(
  state: BoardState,
  cardId: string,
  comment: CardComment,
): BoardState {
  return {
    ...state,
    cards: state.cards.map((c) =>
      c.id === cardId ? { ...c, comments: [...c.comments, comment], version: c.version + 1 } : c,
    ),
  };
}

function matchesQuery(card: KanbanCard, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    card.title.toLowerCase().includes(q) ||
    card.description.toLowerCase().includes(q) ||
    card.id.toLowerCase().includes(q) ||
    card.labels.some((l) => l.toLowerCase().includes(q))
  );
}

export function filterCards(cards: KanbanCard[], filter: BoardFilter): KanbanCard[] {
  const q = filter.query.trim();
  return cards.filter((card) => {
    if (!matchesQuery(card, q)) return false;
    if (filter.priority !== 'all' && card.priority !== filter.priority) return false;
    if (filter.aiLabel !== 'all' && !card.labels.includes(filter.aiLabel)) return false;
    if (filter.assigneeId !== 'all' && !card.assignees.some((a) => a.id === filter.assigneeId)) {
      return false;
    }
    if (filter.project !== 'all' && (card.project ?? 'unassigned') !== filter.project) return false;
    return true;
  });
}

function makeEmptyColumnMap(config: BoardConfig): Record<string, KanbanCard[]> {
  const map: Record<string, KanbanCard[]> = {};
  for (const col of config.columns) {
    map[col.id] = [];
  }
  return map;
}

function sortLaneColumns(group: SwimlaneGroup): SwimlaneGroup {
  for (const colId of Object.keys(group.cardsByColumn)) {
    group.cardsByColumn[colId].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  }
  return group;
}

export function groupBySwimlane(config: BoardConfig, cards: KanbanCard[]): SwimlaneGroup[] {
  if (config.swimlaneKey === 'none') {
    const group: SwimlaneGroup = { id: 'all', label: 'All Cards', cardsByColumn: makeEmptyColumnMap(config) };
    for (const card of cards) {
      if (group.cardsByColumn[card.columnId]) {
        group.cardsByColumn[card.columnId].push(card);
      }
    }
    return [sortLaneColumns(group)];
  }
  const groups = new Map<string, SwimlaneGroup>();
  for (const card of cards) {
    const key =
      config.swimlaneKey === 'project'
        ? (card.project ?? 'unassigned')
        : (card.assignees[0]?.id ?? 'unassigned');
    const label =
      config.swimlaneKey === 'project'
        ? (card.project ?? 'Unassigned Project')
        : (card.assignees[0]?.name ?? 'Unassigned');
    let group = groups.get(key);
    if (!group) {
      group = { id: key, label, cardsByColumn: makeEmptyColumnMap(config) };
      groups.set(key, group);
    }
    if (group.cardsByColumn[card.columnId]) {
      group.cardsByColumn[card.columnId].push(card);
    }
  }
  return Array.from(groups.values())
    .sort((a, b) => a.label.localeCompare(b.label))
    .map(sortLaneColumns);
}

export function serializeBoard(state: BoardState): string {
  return JSON.stringify({ ...state, schemaVersion: KANBAN_SCHEMA_VERSION }, null, 2);
}

export function deserializeBoard(raw: string): BoardState {
  const parsed = JSON.parse(raw) as Partial<BoardState>;
  if (parsed.schemaVersion !== KANBAN_SCHEMA_VERSION) {
    throw new Error(`Unsupported board schemaVersion: ${String(parsed.schemaVersion)}`);
  }
  if (!parsed.config || !Array.isArray(parsed.cards)) {
    throw new Error('Malformed BoardState payload.');
  }
  return {
    schemaVersion: KANBAN_SCHEMA_VERSION,
    config: parsed.config,
    cards: parsed.cards.map((c) => createCard(c)),
  };
}
